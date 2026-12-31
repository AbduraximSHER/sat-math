/**
 * Full practice tests open only when the teacher gives them as an assignment.
 *
 * A student may start and finish a test variant (/api/exam) only when their class has a
 * "test" assignment for it. Everyone else (a student of another class, or a visitor who is
 * not signed in) is refused on the server; the pages only mirror that answer. The teacher
 * (admin session) can open every variant. The switch is in the admin panel, on by default.
 *
 * The questions themselves are public (they ship with the site and the app), so this guards
 * taking a test and getting it graded, not reading it.
 */
import type { D1 } from "@/lib/db";

export const TEST_LOCK_KEY = "test_lock";
/**
 * "Close everything": while the teacher keeps this on, no student (and no visitor) may take any test or
 * assignment: full tests, the mini-test, the diagnostic and the placement test. Lessons stay readable for
 * signed-in students. Missing row means on.
 */
export const HOLD_KEY = "hold";
export const HOLD_MESSAGE = "Test ishlamoqchi bo'lsangiz, sizga faqat o'qituvchi ruxsat bersagina ochiladi.";
export const HOLD_MESSAGE_EN = "Tests open only when your teacher allows you to take them.";
export const TEST_LOCK_MESSAGE =
  "Bu test hali sizga ochilmagan. O'qituvchingiz uni topshiriq qilib bersa, shu yerda ochiladi.";

export const TEST_LOCK_MESSAGE_EN = "This test is not open to you yet. It opens here once your teacher assigns it to you.";

/** What a browser or the app needs to know: is the lock on for this visitor, and which variants are open. */
export type TestLock = { on: boolean; forms: number[]; hold?: boolean };

/** The teacher's switch. Missing row means on. */
export async function testLockOn(database: D1): Promise<boolean> {
  const row = await database.prepare("SELECT value FROM settings WHERE key = ?").bind(TEST_LOCK_KEY).first<{ value: string }>();
  return row?.value !== "off";
}

export async function setTestLock(database: D1, on: boolean): Promise<void> {
  await database
    .prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
    .bind(TEST_LOCK_KEY, on ? "on" : "off")
    .run();
}

/** The teacher's "close everything" switch. Missing row means on. */
export async function holdOn(database: D1): Promise<boolean> {
  const row = await database.prepare("SELECT value FROM settings WHERE key = ?").bind(HOLD_KEY).first<{ value: string }>();
  return row?.value !== "off";
}

export async function setHold(database: D1, on: boolean): Promise<void> {
  await database
    .prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
    .bind(HOLD_KEY, on ? "on" : "off")
    .run();
}

/** Variants given to a class as "test" assignments. */
export async function openForms(database: D1, classId: number): Promise<number[]> {
  const result = await database.prepare("SELECT ref FROM assignments WHERE class_id = ? AND kind = 'test'").bind(classId).all<{ ref: string }>();
  const forms = new Set<number>();
  for (const row of result.results) {
    const form = Number(row.ref);
    if (Number.isInteger(form) && form > 0) forms.add(form);
  }
  return [...forms].sort((a, b) => a - b);
}

/**
 * The lock for one visitor. teacher: an admin session. classId: the signed-in student's class,
 * null for a visitor who is not signed in (every variant is closed to them while the lock is on).
 */
export async function testLockFor(database: D1, teacher: boolean, classId: number | null): Promise<TestLock> {
  if (teacher) return { on: false, forms: [] };
  if (await holdOn(database)) return { on: true, hold: true, forms: [] };
  if (!(await testLockOn(database))) return { on: false, forms: [] };
  return { on: true, forms: classId == null ? [] : await openForms(database, classId) };
}

export function formOpen(lock: TestLock, form: number): boolean {
  return !lock.on || lock.forms.includes(form);
}

/** Drop synced attempts of variants that are closed to the student, except ones the account already holds. */
export function keepOpenAttempts<T extends { form: number; finishedAt: number }>(lock: TestLock, incoming: T[], stored: { finishedAt: number }[]): T[] {
  if (!lock.on) return incoming;
  const known = new Set(stored.map((row) => row.finishedAt));
  return incoming.filter((row) => formOpen(lock, row.form) || known.has(row.finishedAt));
}

/** Read the lock as the browser received it from /api/me, dropping anything malformed. */
export function normalizeTestLock(input: unknown): TestLock | null {
  const value = input as { on?: unknown; forms?: unknown; hold?: unknown } | null;
  if (!value || typeof value.on !== "boolean") return null;
  const forms = Array.isArray(value.forms) ? value.forms.filter((form): form is number => Number.isInteger(form)) : [];
  return value.hold === true ? { on: value.on, forms, hold: true } : { on: value.on, forms };
}
