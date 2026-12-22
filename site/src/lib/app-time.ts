import "server-only";
import type { D1 } from "@/lib/db";

/**
 * Time spent inside the Android app, per student and Tashkent day. The phone counts only the
 * minutes the app itself is open on screen; nothing about other apps or the whole phone.
 */
export type AppDay = { day: string; sec: number };
export type AppTime = { today: number; week: number; month: number; goal: number; days: AppDay[] };

export const TZ_OFFSET_MS = 5 * 3_600_000;

export function tashkentDay(ms: number): string {
  return new Date(ms + TZ_OFFSET_MS).toISOString().slice(0, 10);
}

/** The Monday (Tashkent) of the week that holds ms, as "YYYY-MM-DD". */
export function weekStart(ms: number): string {
  const local = new Date(ms + TZ_OFFSET_MS);
  const back = (local.getUTCDay() + 6) % 7;
  return new Date(local.getTime() - back * 86_400_000).toISOString().slice(0, 10);
}

const isDay = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

/** Clean the phone's rows: only days from two weeks ago to tomorrow, at most 18 hours a day. */
export function cleanDays(input: unknown, nowMs: number): AppDay[] {
  if (!Array.isArray(input)) return [];
  const from = tashkentDay(nowMs - 14 * 86_400_000);
  const to = tashkentDay(nowMs + 86_400_000);
  const out: AppDay[] = [];
  for (const row of input.slice(0, 40)) {
    if (!row || typeof row !== "object") continue;
    const { day, sec } = row as Record<string, unknown>;
    if (!isDay(day) || day < from || day > to) continue;
    if (typeof sec !== "number" || !Number.isFinite(sec) || sec < 0) continue;
    out.push({ day, sec: Math.min(18 * 3600, Math.floor(sec)) });
  }
  return out;
}

export async function saveAppTime(database: D1, studentId: number, days: AppDay[], goal: number, nowMs: number): Promise<void> {
  const cleanGoal = Number.isFinite(goal) ? Math.max(0, Math.min(240, Math.floor(goal))) : 0;
  const statements = days.map((row) =>
    database
      .prepare(
        "INSERT INTO app_time (student_id, day, sec, goal, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(student_id, day) DO UPDATE SET sec = MAX(app_time.sec, excluded.sec), goal = excluded.goal, updated_at = excluded.updated_at",
      )
      .bind(studentId, row.day, row.sec, cleanGoal, nowMs),
  );
  if (statements.length) await database.batch(statements);
}

export async function appTimeFor(database: D1, studentId: number, nowMs: number, span = 30): Promise<AppTime> {
  const from = tashkentDay(nowMs - (span - 1) * 86_400_000);
  const rows = await database
    .prepare("SELECT day, sec, goal FROM app_time WHERE student_id = ? AND day >= ? ORDER BY day")
    .bind(studentId, from)
    .all<{ day: string; sec: number; goal: number }>();
  const today = tashkentDay(nowMs);
  const monday = weekStart(nowMs);
  let week = 0;
  let month = 0;
  let todaySec = 0;
  let goal = 0;
  for (const row of rows.results) {
    month += row.sec;
    if (row.day >= monday) week += row.sec;
    if (row.day === today) todaySec = row.sec;
    goal = row.goal;
  }
  return { today: todaySec, week, month, goal, days: rows.results.map((row) => ({ day: row.day, sec: row.sec })) };
}

/** Minutes in the app this week for every student of a class. */
export async function classWeekSeconds(database: D1, classId: number, nowMs: number): Promise<Record<number, number>> {
  const rows = await database
    .prepare("SELECT t.student_id AS id, SUM(t.sec) AS sec FROM app_time t JOIN students s ON s.id = t.student_id WHERE s.class_id = ? AND t.day >= ? GROUP BY t.student_id")
    .bind(classId, weekStart(nowMs))
    .all<{ id: number; sec: number }>();
  return Object.fromEntries(rows.results.map((row) => [row.id, row.sec]));
}

/** "Ali Valiyev" → "Ali V.": classmates see a first name and an initial, not the full name. */
export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "";
  return `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}

/** This week's questions per day key, from Monday to today. */
export function weekCount(days: Record<string, number>, monday: string, today: string): number {
  let total = 0;
  for (const [day, count] of Object.entries(days)) if (day >= monday && day <= today) total += count;
  return total;
}

