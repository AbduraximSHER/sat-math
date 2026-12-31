import "server-only";
import type { D1 } from "@/lib/db";
import { itemResult } from "@/lib/exam-grade";
import type { ExamItemResult } from "@/lib/exam-history";
import { allLessons } from "@/lib/guide";
import { asExamItems, cleanOutcome, placement, placementStep, type PlacementOutcome, type PlacementRecord, type Step } from "@/lib/placement";
import { placementKeys } from "@/lib/placement-keys";

/**
 * Placement results of signed-in students (tables `placements` and `placement_retakes` in lib/db.ts).
 * A student takes the test once; the teacher can allow one more try from the admin panel.
 */

export const lessonOrder = allLessons().map(({ lesson }) => lesson.code);

/** Grade the questions that have an answer ("" is "I don't know") and find the next stage or the outcome. */
export function gradePlacement(answers: Record<string, string>): { step: Step; results: Record<string, ExamItemResult> } {
  const results: Record<string, ExamItemResult> = {};
  for (const item of asExamItems(placement.items))
    if (typeof answers[item.id] === "string") results[item.id] = itemResult(item, placementKeys[item.id], answers[item.id]);
  const step = placementStep(Object.fromEntries(Object.entries(results).map(([id, row]) => [id, row.result])), lessonOrder);
  return { step, results };
}

type Row = { id: number; level: number; outcome: string; answers: string; created_at: number };

function parse(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

/** A stored attempt with its solutions, rebuilt from the saved answers. */
function record(row: Row): PlacementRecord | null {
  const outcome = cleanOutcome(parse(row.outcome));
  if (!outcome) return null;
  const answers = parse(row.answers);
  const given: Record<string, string> = answers && typeof answers === "object" ? (answers as Record<string, string>) : {};
  return { at: row.created_at, outcome, results: gradePlacement(given).results };
}

export type PlacementState = { latest: PlacementRecord | null; history: { at: number; level: number }[]; canTake: boolean; retake: boolean };

export async function placementState(database: D1, studentId: number): Promise<PlacementState> {
  const [rows, retake] = await Promise.all([
    database.prepare("SELECT id, level, outcome, answers, created_at FROM placements WHERE student_id = ? ORDER BY id DESC LIMIT 10").bind(studentId).all<Row>(),
    database.prepare("SELECT 1 AS yes FROM placement_retakes WHERE student_id = ?").bind(studentId).first(),
  ]);
  const latest = rows.results[0] ? record(rows.results[0]) : null;
  return {
    latest,
    history: rows.results.map((row) => ({ at: row.created_at, level: row.level })),
    canTake: !rows.results.length || Boolean(retake),
    retake: Boolean(retake),
  };
}

/** Save a finished test and use up an allowed retake. */
export async function savePlacement(database: D1, studentId: number, outcome: PlacementOutcome, answers: Record<string, string>, at: number): Promise<void> {
  const kept = Object.fromEntries(placement.items.filter((item) => typeof answers[item.id] === "string").map((item) => [item.id, answers[item.id]]));
  await database.batch([
    database
      .prepare("INSERT INTO placements (student_id, level, outcome, answers, created_at) VALUES (?, ?, ?, ?, ?)")
      .bind(studentId, outcome.level, JSON.stringify(outcome), JSON.stringify(kept), at),
    database.prepare("DELETE FROM placement_retakes WHERE student_id = ?").bind(studentId),
  ]);
}

/** The newest level of every student who took the test, for the class tables. */
export async function latestLevels(database: D1): Promise<Map<number, { level: number; at: number }>> {
  const rows = await database
    .prepare("SELECT p.student_id, p.level, p.created_at FROM placements p WHERE p.id = (SELECT MAX(id) FROM placements WHERE student_id = p.student_id)")
    .all<{ student_id: number; level: number; created_at: number }>();
  return new Map(rows.results.map((row) => [row.student_id, { level: row.level, at: row.created_at }]));
}
