import { createRequire } from "node:module";
import { beforeEach, describe, expect, it } from "vitest";
import type { D1, D1Statement, D1Value } from "@/lib/db";
import { formOpen, holdOn, keepOpenAttempts, normalizeTestLock, openForms, setHold, setTestLock, testLockFor, testLockOn } from "@/lib/test-lock";

// Loaded at run time: the bundled Node types predate node:sqlite.
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");
type Sqlite = { exec: (sql: string) => void; prepare: (sql: string) => { all: (...v: D1Value[]) => unknown[]; run: (...v: D1Value[]) => { changes: number | bigint } } };

function fakeD1(sqlite: Sqlite): D1 {
  const statement = (sql: string, values: D1Value[] = []): D1Statement => ({
    bind: (...next) => statement(sql, next),
    first: async <T,>() => (sqlite.prepare(sql).all(...values)[0] as T) ?? null,
    all: async <T,>() => ({ results: sqlite.prepare(sql).all(...values) as T[] }),
    run: async () => ({ results: [], meta: { changes: Number(sqlite.prepare(sql).run(...values).changes) } }),
  });
  return { prepare: (sql) => statement(sql), batch: async () => [] };
}

let sqlite: Sqlite;
let database: D1;
beforeEach(() => {
  sqlite = new DatabaseSync(":memory:");
  sqlite.exec("CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
  sqlite.exec("CREATE TABLE assignments (id INTEGER PRIMARY KEY, class_id INTEGER, kind TEXT, ref TEXT, target INTEGER, title TEXT, due TEXT, created_at INTEGER)");
  database = fakeD1(sqlite);
  // These tests are about the assignment lock; the "close everything" switch has its own block below.
  sqlite.prepare("INSERT INTO settings (key, value) VALUES ('hold', 'off')").run();
});
const assign = (classId: number, kind: string, ref: string) =>
  sqlite.prepare("INSERT INTO assignments (class_id, kind, ref, target, title, created_at) VALUES (?, ?, ?, 1, '', 1)").run(classId, kind, ref);

describe("test lock", () => {
  it("is on by default and follows the teacher's switch", async () => {
    expect(await testLockOn(database)).toBe(true);
    await setTestLock(database, false);
    expect(await testLockOn(database)).toBe(false);
    await setTestLock(database, true);
    expect(await testLockOn(database)).toBe(true);
  });

  it("opens only the variants given to the student's class as a test", async () => {
    assign(1, "test", "2");
    assign(1, "test", "5");
    assign(1, "lesson", "3");
    assign(2, "test", "4");
    expect(await openForms(database, 1)).toEqual([2, 5]);
    const lock = await testLockFor(database, false, 1);
    expect(lock).toEqual({ on: true, forms: [2, 5] });
    expect(formOpen(lock, 2)).toBe(true);
    expect(formOpen(lock, 3)).toBe(false);
    expect(formOpen(lock, 4)).toBe(false);
  });

  it("closes every variant to a visitor who is not signed in", async () => {
    assign(1, "test", "2");
    const lock = await testLockFor(database, false, null);
    expect(formOpen(lock, 2)).toBe(false);
  });

  it("leaves everything open to the teacher and when switched off", async () => {
    expect(formOpen(await testLockFor(database, true, null), 3)).toBe(true);
    await setTestLock(database, false);
    expect(formOpen(await testLockFor(database, false, null), 3)).toBe(true);
  });

  it("does not take synced attempts of closed variants, but keeps ones already stored", () => {
    const lock = { on: true, forms: [2] };
    const rows = [
      { form: 2, finishedAt: 10 },
      { form: 3, finishedAt: 11 },
      { form: 4, finishedAt: 5 },
    ];
    expect(keepOpenAttempts(lock, rows, [{ finishedAt: 5 }]).map((row) => row.finishedAt)).toEqual([10, 5]);
    expect(keepOpenAttempts({ on: false, forms: [] }, rows, [])).toHaveLength(3);
  });

  it("reads the lock the browser got, dropping junk", () => {
    expect(normalizeTestLock({ on: true, forms: [1, "x", 3] })).toEqual({ on: true, forms: [1, 3] });
    expect(normalizeTestLock(null)).toBeNull();
    expect(normalizeTestLock({ forms: [] })).toBeNull();
  });
});

describe("close everything (hold)", () => {
  beforeEach(() => {
    sqlite.prepare("DELETE FROM settings WHERE key = 'hold'").run();
  });

  it("is on by default and follows the teacher's switch", async () => {
    expect(await holdOn(database)).toBe(true);
    await setHold(database, false);
    expect(await holdOn(database)).toBe(false);
    await setHold(database, true);
    expect(await holdOn(database)).toBe(true);
  });

  it("closes even the variants given as assignments, for students and visitors", async () => {
    assign(1, "test", "2");
    const lock = await testLockFor(database, false, 1);
    expect(lock).toEqual({ on: true, hold: true, forms: [] });
    expect(formOpen(lock, 2)).toBe(false);
    expect(formOpen(await testLockFor(database, false, null), 2)).toBe(false);
  });

  it("leaves everything open to the teacher", async () => {
    expect(await testLockFor(database, true, 1)).toEqual({ on: false, forms: [] });
  });

  it("falls back to the assignment lock once the teacher opens it", async () => {
    assign(1, "test", "2");
    await setHold(database, false);
    expect(await testLockFor(database, false, 1)).toEqual({ on: true, forms: [2] });
  });

  it("drops synced attempts of every variant while on", async () => {
    const lock = await testLockFor(database, false, 1);
    expect(keepOpenAttempts(lock, [{ form: 2, finishedAt: 5 }], [])).toEqual([]);
  });

  it("keeps the hold flag through the browser copy", () => {
    expect(normalizeTestLock({ on: true, forms: [], hold: true })).toEqual({ on: true, forms: [], hold: true });
    expect(normalizeTestLock({ on: true, forms: [3] })).toEqual({ on: true, forms: [3] });
  });
});
