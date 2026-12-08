"use client";

import { useSyncExternalStore } from "react";
import { createStore, readItem, writeItem } from "@/lib/local-store";
import { addActivity, dayKey, DEFAULT_GOAL, isDayKey, scheduleReview, type Days, type Review } from "@/lib/study";

/** What one browser remembers about its own work. Nothing is sent to a server. */
export type BankStatus = "ok" | "no" | "seen";
export type SatStatus = "ok" | "no";

/** Wrong tries before the solution may be opened. */
export const TRIES_BEFORE_SOLUTION = 2;

export type Progress = {
  /** Lessons the teacher or student marked as covered. */
  done: Record<string, true>;
  /**
   * Bank results per lesson: "ok" once solved, "no" while only wrong tries,
   * "seen" when the solution was opened before a correct answer.
   */
  bank: Record<string, Record<string, BankStatus>>;
  /** Wrong tries per lesson and item, for "show the solution after two tries". */
  tries: Record<string, Record<string, number>>;
  /** SAT-style practice results by question id: "ok" when the latest answer was right. */
  sat: Record<string, SatStatus>;
  /** Items to see again, keyed "b:<lesson>:<id>" or "s:<id>", with the day each is due. */
  review: Review;
  /** Questions answered per local day, for the daily goal and the streak. */
  days: Days;
  /** Questions a day the student aims for. */
  goal: number;
  /** The student's SAT date, "YYYY-MM-DD". */
  examDate?: string;
  /** The lesson opened most recently, for "continue". */
  last?: string;
};

const KEY = "sat-progress-v1";
const EMPTY: Progress = { done: {}, bank: {}, tries: {}, sat: {}, review: {}, days: {}, goal: DEFAULT_GOAL };

const isObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

/** Accept stored or imported progress, dropping anything malformed. */
export function normalizeProgress(input: unknown): Progress {
  if (!isObject(input)) return EMPTY;
  const done: Record<string, true> = {};
  if (isObject(input.done)) for (const [code, value] of Object.entries(input.done)) if (value === true) done[code] = true;
  const bank: Progress["bank"] = {};
  if (isObject(input.bank))
    for (const [code, rows] of Object.entries(input.bank)) {
      if (!isObject(rows)) continue;
      const clean: Record<string, BankStatus> = {};
      for (const [id, status] of Object.entries(rows)) if (status === "ok" || status === "no" || status === "seen") clean[id] = status;
      if (Object.keys(clean).length) bank[code] = clean;
    }
  const tries: Progress["tries"] = {};
  if (isObject(input.tries))
    for (const [code, rows] of Object.entries(input.tries)) {
      if (!isObject(rows)) continue;
      const clean: Record<string, number> = {};
      for (const [id, count] of Object.entries(rows))
        if (typeof count === "number" && Number.isFinite(count) && count > 0) clean[id] = Math.min(99, Math.floor(count));
      if (Object.keys(clean).length) tries[code] = clean;
    }
  const sat: Progress["sat"] = {};
  if (isObject(input.sat)) for (const [id, status] of Object.entries(input.sat)) if (status === "ok" || status === "no") sat[id] = status;
  const review: Review = {};
  if (isObject(input.review))
    for (const [key, entry] of Object.entries(input.review))
      if (isObject(entry) && isDayKey(entry.due) && typeof entry.step === "number" && entry.step >= 0 && entry.step < 3)
        review[key] = { step: Math.floor(entry.step), due: entry.due };
  const days: Days = {};
  if (isObject(input.days))
    for (const [day, count] of Object.entries(input.days))
      if (isDayKey(day) && typeof count === "number" && Number.isFinite(count) && count > 0) days[day] = Math.floor(count);
  const goal = typeof input.goal === "number" && input.goal >= 1 && input.goal <= 200 ? Math.floor(input.goal) : DEFAULT_GOAL;
  const progress: Progress = { done, bank, tries, sat, review, days, goal };
  if (isDayKey(input.examDate)) progress.examDate = input.examDate;
  if (typeof input.last === "string") progress.last = input.last;
  return progress;
}

function readProgress(): Progress {
  const raw = readItem(KEY);
  if (!raw) return EMPTY;
  return normalizeProgress(JSON.parse(raw));
}

export const progressStore = createStore(readProgress, (value) => writeItem(KEY, JSON.stringify(value)), EMPTY);

export function useProgress(): Progress {
  return useSyncExternalStore(progressStore.subscribe, progressStore.get, progressStore.getServer);
}

export function setLessonDone(code: string, done: boolean): void {
  progressStore.set((previous) => {
    const next = { ...previous.done };
    if (done) next[code] = true;
    else delete next[code];
    return { ...previous, done: next };
  });
}

/** The pure step behind recordBankResult, kept separate for tests. */
export function withBankResult(previous: Progress, code: string, id: string, correct: boolean, now = Date.now()): Progress {
  const lesson = { ...(previous.bank[code] ?? {}) };
  const tries = { ...(previous.tries[code] ?? {}) };
  if (correct) {
    // A correct answer after opening the solution stays "seen": it was copied, not solved.
    if (lesson[id] !== "seen") lesson[id] = "ok";
  } else {
    if (lesson[id] === undefined) lesson[id] = "no";
    tries[id] = (tries[id] ?? 0) + 1;
  }
  const today = dayKey(now);
  return {
    ...previous,
    bank: { ...previous.bank, [code]: lesson },
    tries: { ...previous.tries, [code]: tries },
    review: scheduleReview(previous.review, `b:${code}:${id}`, correct, today),
    days: addActivity(previous.days, today),
  };
}

export function recordBankResult(code: string, id: string, correct: boolean): void {
  progressStore.set((previous) => withBankResult(previous, code, id, correct));
}

/** The pure step behind markSolutionSeen. A solved item stays solved. */
export function withSolutionSeen(previous: Progress, code: string, id: string, now = Date.now()): Progress {
  const lesson = { ...(previous.bank[code] ?? {}) };
  if (lesson[id] === "ok") return previous;
  lesson[id] = "seen";
  // Reading the solution is not remembering it: see the question again tomorrow.
  const review = scheduleReview(previous.review, `b:${code}:${id}`, false, dayKey(now));
  return { ...previous, bank: { ...previous.bank, [code]: lesson }, review };
}

export function markSolutionSeen(code: string, id: string): void {
  progressStore.set((previous) => withSolutionSeen(previous, code, id));
}

/** The latest answer decides: a question answered wrong stays in "Xatolarim" until answered right. */
export function withSatResult(previous: Progress, id: string, correct: boolean, now = Date.now()): Progress {
  const today = dayKey(now);
  return {
    ...previous,
    sat: { ...previous.sat, [id]: correct ? "ok" : "no" },
    review: scheduleReview(previous.review, `s:${id}`, correct, today),
    days: addActivity(previous.days, today),
  };
}

/** Count questions answered outside the banks, such as a finished practice test. */
export function recordActivity(count: number): void {
  progressStore.set((previous) => ({ ...previous, days: addActivity(previous.days, dayKey(Date.now()), count) }));
}

export function setGoal(goal: number): void {
  progressStore.set((previous) => ({ ...previous, goal: Math.min(200, Math.max(1, Math.round(goal) || 1)) }));
}

export function setExamDate(day: string | null): void {
  progressStore.set((previous) => {
    const next = { ...previous };
    if (day && isDayKey(day)) next.examDate = day;
    else delete next.examDate;
    return next;
  });
}

export function recordSatResult(id: string, correct: boolean): void {
  progressStore.set((previous) => withSatResult(previous, id, correct));
}

export function triesFor(progress: Progress, code: string, id: string): number {
  return progress.tries[code]?.[id] ?? 0;
}

export function replaceProgress(next: Progress): void {
  progressStore.set(next);
}

export function rememberLesson(code: string): void {
  if (progressStore.get().last !== code) progressStore.set((previous) => ({ ...previous, last: code }));
}

export function resetBank(code: string): void {
  progressStore.set((previous) => {
    const bank = { ...previous.bank };
    const tries = { ...previous.tries };
    delete bank[code];
    delete tries[code];
    return { ...previous, bank, tries };
  });
}

export function solvedCount(progress: Progress, code: string): number {
  return Object.values(progress.bank[code] ?? {}).filter((status) => status === "ok").length;
}

/** Items still to work on: tried and wrong, or solved only by opening the solution. */
export function mistakesOf(progress: Progress): { code: string; id: string; status: BankStatus }[] {
  const out: { code: string; id: string; status: BankStatus }[] = [];
  for (const [code, rows] of Object.entries(progress.bank))
    for (const [id, status] of Object.entries(rows)) if (status !== "ok") out.push({ code, id, status });
  return out;
}

/** A compact, copyable backup of this browser's progress. */
export function exportProgress(progress: Progress): string {
  const json = JSON.stringify({ v: 1, ...progress, last: progress.last });
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary);
}

export function importProgress(text: string): Progress | null {
  try {
    const binary = atob(text.trim());
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (!isObject(parsed) || parsed.v !== 1) return null;
    return normalizeProgress(parsed);
  } catch {
    return null;
  }
}

/** Merge a backup into what this browser already has, keeping the better result per item. */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const rank: Record<BankStatus, number> = { no: 0, seen: 1, ok: 2 };
  const bank: Progress["bank"] = {};
  for (const source of [a.bank, b.bank])
    for (const [code, rows] of Object.entries(source)) {
      const target = (bank[code] = { ...(bank[code] ?? {}) });
      for (const [id, status] of Object.entries(rows))
        if (target[id] === undefined || rank[status] > rank[target[id]]) target[id] = status;
    }
  const tries: Progress["tries"] = {};
  for (const source of [a.tries, b.tries])
    for (const [code, rows] of Object.entries(source)) {
      const target = (tries[code] = { ...(tries[code] ?? {}) });
      for (const [id, count] of Object.entries(rows)) target[id] = Math.max(target[id] ?? 0, count);
    }
  const sat: Progress["sat"] = { ...b.sat };
  for (const [id, status] of Object.entries(a.sat)) if (status === "ok" || sat[id] === undefined) sat[id] = status;
  // The earlier review step is the cautious one: keep seeing the item until both copies agree.
  const review: Review = { ...b.review };
  for (const [key, entry] of Object.entries(a.review))
    if (!review[key] || entry.step < review[key].step || (entry.step === review[key].step && entry.due < review[key].due)) review[key] = entry;
  const days: Days = { ...b.days };
  for (const [day, count] of Object.entries(a.days)) days[day] = Math.max(days[day] ?? 0, count);
  const merged: Progress = { done: { ...a.done, ...b.done }, bank, tries, sat, review, days, goal: a.goal };
  const examDate = a.examDate ?? b.examDate;
  if (examDate) merged.examDate = examDate;
  const last = a.last ?? b.last;
  if (last) merged.last = last;
  return merged;
}
