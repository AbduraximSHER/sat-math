import raw from "../../data/placement.json";
import type { ExamItem } from "@/lib/exam";
import type { ExamItemResult } from "@/lib/exam-history";

/**
 * The placement test (/daraja): 24 questions in four stages of six, from fractions to SAT level.
 * A stage is passed with `pass` right answers; the test stops at the first stage that is not passed.
 * The level is the number of stages passed plus one, 1 to 5.
 */
export type PlacementItem = Omit<ExamItem, "domain"> & { domain: string; stage: number };
export type PlacementStage = { id: string; en: string; uz: string };
export type PlacementLevel = { level: number; en: string; uz: string; note: string };

export const placement = raw as unknown as { pass: number; stages: PlacementStage[]; levels: PlacementLevel[]; items: PlacementItem[] };

export const STAGE_COUNT = placement.stages.length;
export const TOP_LEVEL = STAGE_COUNT + 1;

export function stageItems(stage: number): PlacementItem[] {
  return placement.items.filter((item) => item.stage === stage);
}

/** The questions as test items, for the shared question and review components. */
export const asExamItems = (items: PlacementItem[]): ExamItem[] => items as unknown as ExamItem[];

export const levelInfo = (level: number): PlacementLevel => placement.levels.find((row) => row.level === level) ?? placement.levels[0];

export type StageScore = { correct: number; total: number; passed: boolean };

export type PlacementOutcome = {
  level: number;
  /** The stages taken, in order; only the last can be one that was not passed. */
  stages: StageScore[];
  /** The lesson to start from: the first missed lesson of the stage that stopped the test. Null when every stage was passed. */
  start: string | null;
  /** Lessons missed in stages that were passed, in teaching order. */
  review: string[];
};

export type Step = { done: false; stage: number } | { done: true; outcome: PlacementOutcome };

type Result = ExamItemResult["result"] | undefined;

/**
 * Walk the stages in order. A stage with any question not answered yet (blank counts as answered)
 * is the next one to show; a stage that is not passed ends the test.
 */
export function placementStep(results: Record<string, Result>, order: string[]): Step {
  const stages: StageScore[] = [];
  const missedBy: string[][] = [];
  for (let stage = 1; stage <= STAGE_COUNT; stage += 1) {
    const items = stageItems(stage);
    if (items.some((item) => results[item.id] === undefined)) return { done: false, stage };
    const correct = items.filter((item) => results[item.id] === "correct").length;
    const passed = correct >= placement.pass;
    stages.push({ correct, total: items.length, passed });
    missedBy.push(items.filter((item) => results[item.id] !== "correct").map((item) => item.skill));
    if (!passed) break;
  }
  const rank = (code: string) => {
    const index = order.indexOf(code);
    return index === -1 ? order.length : index;
  };
  const sorted = (codes: string[]) => [...new Set(codes)].sort((a, b) => rank(a) - rank(b));
  const last = stages[stages.length - 1];
  const start = last.passed ? null : (sorted(missedBy[missedBy.length - 1])[0] ?? null);
  const review = sorted(missedBy.slice(0, last.passed ? missedBy.length : -1).flat()).filter((code) => code !== start);
  return { done: true, outcome: { level: stages.filter((row) => row.passed).length + 1, stages, start, review } };
}

/** What a finished test keeps: when, the outcome, and each answered question with its solution. */
export type PlacementRecord = { at: number; outcome: PlacementOutcome; results: Record<string, ExamItemResult> };

/** A stored outcome from the database or a phone, dropping anything malformed. */
export function cleanOutcome(value: unknown): PlacementOutcome | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const level = Number(row.level);
  if (!Number.isInteger(level) || level < 1 || level > TOP_LEVEL || !Array.isArray(row.stages)) return null;
  const stages = row.stages.slice(0, STAGE_COUNT).flatMap((stage) => {
    if (!stage || typeof stage !== "object") return [];
    const s = stage as Record<string, unknown>;
    return typeof s.correct === "number" && typeof s.total === "number" ? [{ correct: s.correct, total: s.total, passed: s.passed === true }] : [];
  });
  const code = (text: unknown) => typeof text === "string" && /^\d\.\d{1,2}$/.test(text);
  return {
    level,
    stages,
    start: code(row.start) ? (row.start as string) : null,
    review: Array.isArray(row.review) ? (row.review.filter(code) as string[]).slice(0, 30) : [],
  };
}
