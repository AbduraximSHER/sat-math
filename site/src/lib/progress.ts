"use client";

import { useSyncExternalStore } from "react";
import { createStore, readItem, writeItem } from "@/lib/local-store";
import { EMPTY_PROGRESS as EMPTY, cleanTarget, isObject, normalizeProgress, type BankStatus, type Progress } from "@/lib/progress-data";
import { addActivity, dayKey, isDayKey, scheduleReview } from "@/lib/study";

export * from "@/lib/progress-data";

const KEY = "sat-progress-v1";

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
    review: scheduleReview(previous.review, `b:${code}:${id}`, correct, today, previous.examDate),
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
  const review = scheduleReview(previous.review, `b:${code}:${id}`, false, dayKey(now), previous.examDate);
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
    review: scheduleReview(previous.review, `s:${id}`, correct, today, previous.examDate),
    days: addActivity(previous.days, today),
  };
}

/** Count questions answered outside the banks, such as a finished practice test. */
export function recordActivity(count: number): void {
  progressStore.set((previous) => ({ ...previous, days: addActivity(previous.days, dayKey(Date.now()), count) }));
}

/** Keep the level test's advice with the progress, so the daily plan follows it on every device. */
export function recordPlacement(at: number, outcome: { level: number; start: string | null; review: string[] }): void {
  if (progressStore.get().placement?.at === at) return;
  progressStore.set((previous) => ({ ...previous, placement: { at, level: outcome.level, start: outcome.start, review: outcome.review } }));
}

export function setGoal(goal: number): void {
  progressStore.set((previous) => ({ ...previous, goal: Math.min(200, Math.max(1, Math.round(goal) || 1)) }));
}

export function setTarget(score: number | null): void {
  progressStore.set((previous) => {
    const next = { ...previous };
    const target = cleanTarget(score);
    if (target) next.target = target;
    else delete next.target;
    return next;
  });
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
