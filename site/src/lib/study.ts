/**
 * Study habits, as pure functions over plain data: spaced review, daily
 * activity, streaks and the exam countdown. Dates are local calendar days
 * ("2026-12-08"), so "tomorrow" means the student's tomorrow.
 */

/** Days until the next review after each correct answer: 1, then 3, then 7, then done. */
export const REVIEW_DAYS = [1, 3, 7] as const;

export type ReviewEntry = { step: number; due: string };
export type Review = Record<string, ReviewEntry>;
export type Days = Record<string, number>;

export const DEFAULT_GOAL = 10;
const KEEP_DAYS = 120;

const pad = (value: number) => String(value).padStart(2, "0");

export function dayKey(time: number): string {
  const date = new Date(time);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(day: string, count: number): string {
  const [year, month, date] = day.split("-").map(Number);
  return dayKey(new Date(year, month - 1, date + count, 12).getTime());
}

export function isDayKey(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** Whole days from today to a day; negative once it has passed. */
export function daysUntil(day: string, today: string): number {
  const at = (key: string) => {
    const [year, month, date] = key.split("-").map(Number);
    return Date.UTC(year, month - 1, date);
  };
  return Math.round((at(day) - at(today)) / 86_400_000);
}

/**
 * Keys: "b:<lesson>:<id>" for a lesson bank item, "s:<id>" for an SAT-style one.
 *
 * A wrong answer (or an opened solution) puts the item on the list for tomorrow.
 * A correct answer on or after the due day moves it on: 3 days, then 7, then off
 * the list. A correct answer before it is due changes nothing, so retrying right
 * after a mistake does not count as remembering.
 */
export function scheduleReview(review: Review, key: string, correct: boolean, today: string): Review {
  const entry = review[key];
  if (!correct) return { ...review, [key]: { step: 0, due: addDays(today, REVIEW_DAYS[0]) } };
  if (!entry || entry.due > today) return review;
  const step = entry.step + 1;
  const next = { ...review };
  if (step >= REVIEW_DAYS.length) delete next[key];
  else next[key] = { step, due: addDays(today, REVIEW_DAYS[step]) };
  return next;
}

export function dueReviews(review: Review, today: string): string[] {
  return Object.entries(review)
    .filter(([, entry]) => entry.due <= today)
    .sort((a, b) => a[1].due.localeCompare(b[1].due) || a[0].localeCompare(b[0]))
    .map(([key]) => key);
}

/** Count one more answered question today, keeping only recent days. */
export function addActivity(days: Days, today: string, count = 1): Days {
  const next: Days = { ...days, [today]: (days[today] ?? 0) + count };
  const keys = Object.keys(next).sort();
  for (const old of keys.slice(0, Math.max(0, keys.length - KEEP_DAYS))) delete next[old];
  return next;
}

/** Days in a row with the daily goal met, up to today; today still counts as open until it ends. */
export function streak(days: Days, goal: number, today: string): number {
  let day = (days[today] ?? 0) >= goal ? today : addDays(today, -1);
  let count = 0;
  while ((days[day] ?? 0) >= goal) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}

export function parseReviewKey(key: string): { kind: "bank"; code: string; id: string } | { kind: "sat"; id: string } | null {
  const bank = /^b:([^:]+):(.+)$/.exec(key);
  if (bank) return { kind: "bank", code: bank[1], id: bank[2] };
  const sat = /^s:(.+)$/.exec(key);
  return sat ? { kind: "sat", id: sat[1] } : null;
}
