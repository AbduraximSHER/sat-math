/**
 * What the admin panel shows about a student, computed from the progress and
 * test history their browser syncs. Pure functions over plain data.
 */
import type { ExamAttempt } from "@/lib/exam-history";
import { skillTotals, weakSkills, type SkillRow } from "@/lib/insights";
import type { Progress } from "@/lib/progress-data";
import { addDays, dueReviews, streak } from "@/lib/study";

export type AssignmentKind = "lesson" | "sat" | "test";
export type Assignment = {
  id: number;
  class_id: number;
  kind: AssignmentKind;
  ref: string;
  target: number;
  title: string;
  due: string | null;
  created_at: number;
};

export type StudentSummary = {
  bankSolved: number;
  satCorrect: number;
  satAnswered: number;
  tests: number;
  lastScore: number | null;
  bestScore: number | null;
  today: number;
  goal: number;
  streak: number;
  reviewsDue: number;
  examDate: string | null;
  /** The SAT Math score the student aims for, when they set one. */
  scoreTarget: number | null;
  lessonsDone: number;
  activity: number[];
  weak: SkillRow[];
  /** The newest test results, newest first. */
  recentTests: { form: number; point: number; finishedAt: number }[];
};

const isObject = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);

/** Keep only well-formed attempts, newest first, at most a few, without the per-question detail. */
export function normalizeAttempts(input: unknown, keep = 12): ExamAttempt[] {
  if (!Array.isArray(input)) return [];
  const rows = input.filter(
    (row): row is ExamAttempt =>
      isObject(row) &&
      typeof row.form === "number" &&
      typeof row.finishedAt === "number" &&
      isObject(row.score) &&
      typeof (row.score as Record<string, unknown>).point === "number" &&
      isObject(row.skills),
  );
  return rows.sort((a, b) => b.finishedAt - a.finishedAt).slice(0, keep);
}

/** Merge two histories by finish time, newest first. */
export function mergeAttempts(a: ExamAttempt[], b: ExamAttempt[], keep = 12): ExamAttempt[] {
  const byTime = new Map<number, ExamAttempt>();
  for (const row of [...a, ...b]) if (!byTime.has(row.finishedAt)) byTime.set(row.finishedAt, row);
  return [...byTime.values()].sort((x, y) => y.finishedAt - x.finishedAt).slice(0, keep);
}

export function summarize(progress: Progress, exams: ExamAttempt[], satSkill: Record<string, string>, today: string): StudentSummary {
  const bankSolved = Object.values(progress.bank).reduce((sum, rows) => sum + Object.values(rows).filter((s) => s === "ok").length, 0);
  const sat = Object.values(progress.sat);
  return {
    bankSolved,
    satCorrect: sat.filter((status) => status === "ok").length,
    satAnswered: sat.length,
    tests: exams.length,
    lastScore: exams[0]?.score.point ?? null,
    bestScore: exams.length ? Math.max(...exams.map((row) => row.score.point)) : null,
    today: progress.days[today] ?? 0,
    goal: progress.goal,
    streak: streak(progress.days, progress.goal, today),
    reviewsDue: dueReviews(progress.review, today).length,
    examDate: progress.examDate ?? null,
    scoreTarget: progress.target ?? null,
    lessonsDone: Object.keys(progress.done).length,
    activity: Array.from({ length: 14 }, (_, index) => progress.days[addDays(today, index - 13)] ?? 0),
    weak: weakSkills(skillTotals(progress, satSkill, exams.slice(0, 3).map((row) => row.skills)), 5),
    recentTests: exams.slice(0, 5).map((row) => ({ form: row.form, point: row.score.point, finishedAt: row.finishedAt })),
  };
}

export type AssignmentStatus = { done: number; target: number; complete: boolean; score: number | null };

/**
 * How far a student is with one assignment:
 * lesson: bank questions of that lesson solved; sat: correct answers in that
 * SAT topic; test: the form finished after the assignment was given (best score).
 */
export function assignmentStatus(assignment: Assignment, progress: Progress, exams: ExamAttempt[]): AssignmentStatus {
  const { kind, ref, target } = assignment;
  if (kind === "lesson") {
    const done = Object.values(progress.bank[ref] ?? {}).filter((status) => status === "ok").length;
    return { done: Math.min(done, target), target, complete: done >= target, score: null };
  }
  if (kind === "sat") {
    const done = Object.entries(progress.sat).filter(([id, status]) => status === "ok" && id.startsWith(`${ref}-`)).length;
    return { done: Math.min(done, target), target, complete: done >= target, score: null };
  }
  const attempts = exams.filter((row) => String(row.form) === ref && row.finishedAt >= assignment.created_at);
  const score = attempts.length ? Math.max(...attempts.map((row) => row.score.point)) : null;
  return { done: attempts.length ? 1 : 0, target: 1, complete: attempts.length > 0, score };
}
