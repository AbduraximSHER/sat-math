import type { ExamItemResult } from "@/lib/exam-history";

/** 35 minutes for 22 questions. */
export const PACE_SECONDS = 95;
const RUSHED_SECONDS = 20;

export type TimeSummary = {
  /** Mean seconds per question seen. */
  average: number;
  averageCorrect: number | null;
  averageMissed: number | null;
  /** The questions that took longest, only those well over the pace. */
  slowest: { id: string; seconds: number; correct: boolean }[];
  /** Missed after a very short look: worth a second read next time. */
  rushed: number;
};

/** What the clock says about one finished test. Null when the test was taken before times were kept. */
export function timeSummary(times: Record<string, number> | undefined, results: Record<string, ExamItemResult>): TimeSummary | null {
  const rows = Object.entries(results)
    .map(([id, row]) => ({ id, seconds: times?.[id] ?? 0, result: row.result }))
    .filter((row) => row.seconds > 0);
  if (rows.length < 5) return null;
  const mean = (list: typeof rows) => (list.length ? Math.round(list.reduce((sum, row) => sum + row.seconds, 0) / list.length) : null);
  return {
    average: mean(rows)!,
    averageCorrect: mean(rows.filter((row) => row.result === "correct")),
    averageMissed: mean(rows.filter((row) => row.result !== "correct")),
    slowest: rows
      .filter((row) => row.seconds >= PACE_SECONDS * 1.5)
      .sort((a, b) => b.seconds - a.seconds)
      .slice(0, 3)
      .map((row) => ({ id: row.id, seconds: row.seconds, correct: row.result === "correct" })),
    rushed: rows.filter((row) => row.result === "incorrect" && row.seconds < RUSHED_SECONDS).length,
  };
}

/** Milliseconds per question, as kept during the test, to whole seconds. */
export function toSeconds(spent: Record<string, number>): Record<string, number> {
  return Object.fromEntries(Object.entries(spent).map(([id, ms]) => [id, Math.round(ms / 1000)]));
}

export function clockText(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
