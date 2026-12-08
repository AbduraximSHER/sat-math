import { describe, expect, it } from "vitest";
import { assignmentStatus, mergeAttempts, normalizeAttempts, summarize, type Assignment } from "@/lib/classroom";
import type { ExamAttempt } from "@/lib/exam-history";
import { normalizeProgress } from "@/lib/progress";

const attempt = (form: number, finishedAt: number, point: number): ExamAttempt => ({
  form,
  finishedAt,
  seconds: 60,
  route: "hard",
  m1Correct: 15,
  m2Correct: 10,
  score: { raw: 25, point, low: point - 40, high: point + 40 },
  results: {},
  domains: {},
  skills: { "2.6": { correct: 1, total: 2 } },
});

const base: Assignment = { id: 1, class_id: 1, kind: "lesson", ref: "2.6", target: 3, title: "", due: null, created_at: 1000 };

describe("classroom", () => {
  it("drops malformed attempts and keeps newest first", () => {
    const rows = normalizeAttempts([attempt(1, 5, 500), { form: "x" }, attempt(2, 9, 600), null]);
    expect(rows.map((row) => row.finishedAt)).toEqual([9, 5]);
    expect(normalizeAttempts("nope")).toEqual([]);
  });

  it("merges histories by finish time without duplicates", () => {
    const merged = mergeAttempts([attempt(1, 5, 500)], [attempt(1, 5, 500), attempt(2, 7, 650)]);
    expect(merged.map((row) => row.finishedAt)).toEqual([7, 5]);
  });

  it("measures lesson and SAT assignments by correct answers", () => {
    const progress = normalizeProgress({
      bank: { "2.6": { "001": "ok", "002": "ok", "003": "no" } },
      sat: { "slope-11": "ok", "slope-12": "ok", "slope-13": "ok", "slopex-11": "ok" },
    });
    expect(assignmentStatus(base, progress, [])).toEqual({ done: 2, target: 3, complete: false, score: null });
    expect(assignmentStatus({ ...base, kind: "sat", ref: "slope" }, progress, [])).toMatchObject({ done: 3, complete: true });
  });

  it("counts a test only when taken after it was assigned, with the best score", () => {
    const test = { ...base, kind: "test" as const, ref: "2", target: 1 };
    expect(assignmentStatus(test, normalizeProgress({}), [attempt(2, 500, 700)]).complete).toBe(false);
    expect(assignmentStatus(test, normalizeProgress({}), [attempt(2, 2000, 600), attempt(2, 3000, 650), attempt(1, 4000, 800)])).toEqual({
      done: 1,
      target: 1,
      complete: true,
      score: 650,
    });
  });

  it("summarizes a student", () => {
    const progress = normalizeProgress({
      bank: { "2.6": { "001": "ok", "002": "no", "003": "no" } },
      days: { "2026-12-07": 10, "2026-12-08": 4 },
      review: { "s:a": { step: 0, due: "2026-12-08" } },
      goal: 10,
    });
    const summary = summarize(progress, [attempt(1, 5, 520), attempt(1, 9, 610)], {}, "2026-12-08");
    expect(summary).toMatchObject({ bankSolved: 1, tests: 2, lastScore: 520, bestScore: 610, today: 4, streak: 1, reviewsDue: 1 });
    expect(summary.activity).toHaveLength(14);
    expect(summary.activity.at(-1)).toBe(4);
    expect(summary.weak.map((row) => row.code)).toEqual(["2.6"]);
  });
});
