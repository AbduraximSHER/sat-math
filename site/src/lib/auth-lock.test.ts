import { beforeEach, describe, expect, it } from "vitest";
import { hashSecret, joinOrSignIn } from "@/lib/auth";
import type { D1 } from "@/lib/db";
import { fakeD1, type Sqlite } from "@/test/fake-d1";

const CODE = "ABC234";
const PIN = "7391";

describe("student PIN lock", () => {
  let sqlite: Sqlite;
  let database: D1;

  beforeEach(async () => {
    ({ sqlite, database } = fakeD1());
    sqlite.exec(`INSERT INTO classes (id, name, code, created_at) VALUES (1, '7-A', '${CODE}', 1)`);
    sqlite.prepare("INSERT INTO students (id, class_id, name, name_key, pin_hash, salt, created_at) VALUES (1, 1, 'Ali Valiyev', 'ali valiyev', ?, 's', 1)").run(await hashSecret(PIN, "s"));
  });

  const row = () => sqlite.prepare("SELECT failed, locked_until FROM students WHERE id = 1").all()[0] as { failed: number; locked_until: number };

  it("checks at most five of 50 parallel wrong PINs, then refuses the right PIN while locked", async () => {
    const results = await Promise.all(Array.from({ length: 50 }, (_, i) => joinOrSignIn(database, CODE, "Ali Valiyev", String(1000 + i))));
    const errors = results.map((r) => (r.ok ? "ok" : r.error));
    expect(errors.filter((e) => e === "ok")).toEqual([]);
    expect(errors.filter((e) => e === "wrong-pin").length).toBe(4);
    expect(errors.filter((e) => e === "locked").length).toBe(46);
    expect(results.every((r) => r.ok || r.error === "wrong-pin" || (r.minutes ?? 0) > 0)).toBe(true);
    expect(row().locked_until).toBeGreaterThan(Date.now());

    const right = await joinOrSignIn(database, CODE, "Ali Valiyev", PIN);
    expect(right).toMatchObject({ ok: false, error: "locked" });
    // Right PINs sent in parallel are refused too.
    const parallel = await Promise.all(Array.from({ length: 10 }, () => joinOrSignIn(database, CODE, "ali  valiyev", PIN)));
    expect(parallel.every((r) => !r.ok && r.error === "locked")).toBe(true);
  });

  it("lets the right PIN in after the lock runs out, and resets the count", async () => {
    await Promise.all(Array.from({ length: 12 }, (_, i) => joinOrSignIn(database, CODE, "Ali Valiyev", String(2000 + i))));
    sqlite.exec("UPDATE students SET locked_until = 1 WHERE id = 1");
    expect(await joinOrSignIn(database, CODE, "Ali Valiyev", "0000")).toEqual({ ok: false, error: "wrong-pin" });
    expect(row().failed).toBe(1);
    expect(await joinOrSignIn(database, CODE, "Ali Valiyev", PIN)).toEqual({ ok: true, studentId: 1, created: false });
    expect(row()).toEqual({ failed: 0, locked_until: 0 });
  });

  it("keeps the old answers one at a time: four wrong-pin, then locked with ten minutes", async () => {
    for (let i = 0; i < 4; i += 1) expect(await joinOrSignIn(database, CODE, "Ali Valiyev", "0000")).toEqual({ ok: false, error: "wrong-pin" });
    expect(await joinOrSignIn(database, CODE, "Ali Valiyev", "0000")).toEqual({ ok: false, error: "locked", minutes: 10 });
    expect(await joinOrSignIn(database, CODE, "Ali Valiyev", PIN)).toMatchObject({ ok: false, error: "locked" });
  });

  it("still joins a new name and takes a new PIN after a reset", async () => {
    expect(await joinOrSignIn(database, CODE, "Vali", "1234")).toMatchObject({ ok: true, created: true });
    sqlite.exec("UPDATE students SET pin_hash = NULL, salt = NULL WHERE id = 1");
    expect(await joinOrSignIn(database, CODE, "Ali Valiyev", "5555")).toEqual({ ok: true, studentId: 1, created: false });
    expect(await joinOrSignIn(database, CODE, "Ali Valiyev", "5555")).toEqual({ ok: true, studentId: 1, created: false });
  });
});
