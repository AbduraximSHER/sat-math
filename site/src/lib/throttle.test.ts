import { beforeEach, describe, expect, it } from "vitest";
import { checkAdminPassword, setupAdmin } from "@/lib/auth";
import type { D1 } from "@/lib/db";
import { fakeD1, type Sqlite } from "@/test/fake-d1";
import { startAdminAttempt, throttleKey } from "./throttle";
import { GLOBAL_MAX_TRIES, MAX_TRIES, addressKey, ipv6Network } from "./throttle-rule";

const from = (ip: string | null, extra: Record<string, string> = {}) => ({ headers: new Headers({ ...(ip ? { "cf-connecting-ip": ip } : {}), ...extra }) });

describe("address key", () => {
  it("uses cf-connecting-ip only", () => {
    expect(throttleKey(from("203.0.113.7"), "admin")).toBe("admin:203.0.113.7");
    expect(throttleKey(from(null, { "x-forwarded-for": "198.51.100.1" }), "admin")).toBe("admin:unknown");
    expect(throttleKey(from("203.0.113.7", { "x-forwarded-for": "198.51.100.1" }), "admin")).toBe("admin:203.0.113.7");
  });

  it("keys IPv6 by its /64 network", () => {
    expect(addressKey("2001:db8:1:2:3:4:5:6")).toBe("2001:db8:1:2::/64");
    expect(addressKey("2001:0db8:0001:0002:ffff:ffff:ffff:ffff")).toBe("2001:db8:1:2::/64");
    expect(addressKey("2001:db8:1:2::abcd")).toBe("2001:db8:1:2::/64");
    expect(addressKey("2001:DB8::1")).toBe("2001:db8:0:0::/64");
    expect(addressKey("2001:db8:1::")).toBe("2001:db8:1:0::/64");
    expect(addressKey("::1")).toBe("0:0:0:0::/64");
    expect(addressKey("::ffff:192.0.2.1")).toBe("0:0:0:0::/64");
    expect(addressKey("fe80::1%eth0")).toBe("fe80:0:0:0::/64");
    expect(addressKey("2001:db8:1:2:3:4:5:6") === addressKey("2001:db8:1:2:ffff::")).toBe(true);
    expect(addressKey("2001:db8:1:2::") === addressKey("2001:db8:1:3::")).toBe(false);
  });

  it("keeps an address it cannot read as it is", () => {
    expect(ipv6Network("1:2:3")).toBeNull();
    expect(ipv6Network("1::2::3")).toBeNull();
    expect(ipv6Network("1:2:3:4:5:6:7:8:9")).toBeNull();
    expect(addressKey("zz::1")).toBe("zz::1");
    expect(addressKey("")).toBe("unknown");
  });
});

describe("admin attempts", () => {
  let sqlite: Sqlite;
  let database: D1;
  const PASSWORD = "to'g'ri parol";

  beforeEach(async () => {
    ({ sqlite, database } = fakeD1());
    await setupAdmin(database, PASSWORD);
  });

  /** One sign-in as the route does it: count, check, then fail or succeed. */
  async function signIn(ip: string, password: string): Promise<"ok" | "wrong" | "locked" | "refused"> {
    const attempt = await startAdminAttempt(database, from(ip));
    if (!attempt.allowed) return "refused";
    if (!(await checkAdminPassword(database, password))) return (await attempt.fail()) ? "locked" : "wrong";
    await attempt.succeed();
    return "ok";
  }
  const tally = (results: string[]) => Object.fromEntries(["ok", "wrong", "locked", "refused"].map((k) => [k, results.filter((r) => r === k).length]));

  it("lets only MAX_TRIES of 50 parallel wrong passwords be checked, then refuses the right one", async () => {
    const results = await Promise.all(Array.from({ length: 50 }, (_, i) => signIn("203.0.113.7", `xato ${i}`)));
    expect(tally(results)).toEqual({ ok: 0, wrong: MAX_TRIES - 1, locked: 1, refused: 50 - MAX_TRIES });
    expect(await signIn("203.0.113.7", PASSWORD)).toBe("refused");
    // Another address is not locked out.
    expect(await signIn("198.51.100.1", PASSWORD)).toBe("ok");
  });

  it("starts a fresh count when the lock has run out, and a right password clears it", async () => {
    await Promise.all(Array.from({ length: 20 }, () => signIn("203.0.113.7", "xato")));
    sqlite.exec("UPDATE throttle SET locked_until = 1 WHERE key = 'admin:203.0.113.7'");
    expect(await signIn("203.0.113.7", "xato")).toBe("wrong");
    expect(await signIn("203.0.113.7", PASSWORD)).toBe("ok");
    expect(sqlite.prepare("SELECT * FROM throttle WHERE key = 'admin:203.0.113.7'").all()).toEqual([]);
  });

  it("caps tries from all addresses together, even in parallel", async () => {
    // 100 addresses, 3 tries each: no single address reaches its own limit.
    const tries = Array.from({ length: 100 }, (_, i) => Array.from({ length: 3 }, () => signIn(`10.0.${i}.1`, "xato"))).flat();
    const results = await Promise.all(tries);
    const checked = results.filter((r) => r !== "refused").length;
    expect(checked).toBe(GLOBAL_MAX_TRIES);
    // While the hour's cap holds, even the right password is refused (the cost of a global cap).
    expect(await signIn("192.0.2.50", PASSWORD)).toBe("refused");
    // Refused tries did not use up the addresses' own counters.
    const own = sqlite.prepare("SELECT MAX(failed) AS most FROM throttle WHERE key LIKE 'admin:10.%'").all()[0] as { most: number };
    expect(own.most).toBeLessThanOrEqual(3);
  });

  it("does not count right passwords against the global cap", async () => {
    for (let i = 0; i < GLOBAL_MAX_TRIES + 5; i += 1) expect(await signIn(`10.1.${i}.1`, PASSWORD)).toBe("ok");
    expect(await signIn("10.2.0.1", "xato")).toBe("wrong");
  });

  it("lets a right TEACHER_PIN take back its own try but not earlier failures", async () => {
    for (let i = 0; i < MAX_TRIES - 1; i += 1) expect(await signIn("203.0.113.7", "xato")).toBe("wrong");
    const pinTry = await startAdminAttempt(database, from("203.0.113.7"));
    expect(pinTry.allowed).toBe(true);
    if (pinTry.allowed) await pinTry.undo();
    expect(await signIn("203.0.113.7", "xato")).toBe("locked");
    expect(await signIn("203.0.113.7", PASSWORD)).toBe("refused");
  });

  it("reads a lock left by the old code as a lock", async () => {
    sqlite.exec(`INSERT INTO throttle (key, failed, locked_until, updated_at) VALUES ('admin:203.0.113.9', 0, ${Date.now() + 600_000}, 1)`);
    const results = await Promise.all(Array.from({ length: 20 }, () => signIn("203.0.113.9", PASSWORD)));
    expect(new Set(results)).toEqual(new Set(["refused"]));
  });
});
