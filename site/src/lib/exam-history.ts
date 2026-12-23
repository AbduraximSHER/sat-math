"use client";

import { useSyncExternalStore } from "react";
import type { Route } from "@/lib/exam";
import { createStore, readItem, writeItem } from "@/lib/local-store";

/** What the grading route returns for one question. */
export type ExamItemResult = {
  result: "correct" | "incorrect" | "blank";
  given: string;
  answer: string;
  solutionEn: string;
  solutionUz: string;
};

export type Tally = { correct: number; total: number };

export type ExamOutcome = {
  route: Route;
  m1Correct: number;
  m2Correct: number;
  score: { raw: number; point: number; low: number; high: number };
  results: Record<string, ExamItemResult>;
  domains: Record<string, Tally>;
  skills: Record<string, Tally>;
};

export type ExamAttempt = ExamOutcome & {
  form: number;
  finishedAt: number;
  seconds: number;
  /** Seconds spent on each question, by id. Stays on this device; missing in older attempts. */
  times?: Record<string, number>;
};

/** A test in progress, so a refresh or a closed tab does not lose it. */
export type ExamSession = {
  form: number;
  phase: "m1" | "m2";
  route: Route | null;
  m1: Record<string, string>;
  m2: Record<string, string>;
  flags: string[];
  /** Choices the student crossed out, by question id. Missing in sessions saved before this was added. */
  struck?: Record<string, string[]>;
  index: number;
  /** When the current module's time runs out, in ms since the epoch. */
  deadline: number;
  startedAt: number;
  /** Milliseconds each question was on the screen, by id. */
  spent?: Record<string, number>;
};

const HISTORY_KEY = "sat-exam-history-v1";
const SESSION_KEY = "sat-exam-v1";
const KEEP = 12;

function readJson<T>(key: string, fallback: T): T {
  const text = readItem(key);
  if (!text) return fallback;
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

const NO_HISTORY: ExamAttempt[] = [];

export const historyStore = createStore<ExamAttempt[]>(
  () => {
    const rows = readJson<unknown>(HISTORY_KEY, []);
    return Array.isArray(rows) ? (rows as ExamAttempt[]).filter((row) => row && typeof row.form === "number" && row.score) : [];
  },
  (value) => writeItem(HISTORY_KEY, JSON.stringify(value)),
  NO_HISTORY,
);

export function useExamHistory(): ExamAttempt[] {
  return useSyncExternalStore(historyStore.subscribe, historyStore.get, historyStore.getServer);
}

/** Newest first; only the last few are kept, each with its full review. */
export function saveAttempt(attempt: ExamAttempt): void {
  historyStore.set((previous) => [attempt, ...previous].slice(0, KEEP));
}

export function readSession(): ExamSession | null {
  const row = readJson<ExamSession | null>(SESSION_KEY, null);
  return row && typeof row.form === "number" && (row.phase === "m1" || row.phase === "m2") ? row : null;
}

export function writeSession(session: ExamSession | null): void {
  if (session) writeItem(SESSION_KEY, JSON.stringify(session));
  else {
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  }
}
