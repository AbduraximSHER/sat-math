import type { Tally } from "@/lib/exam-history";
import type { Progress } from "@/lib/progress-data";

export type SkillRow = { code: string; correct: number; total: number; share: number };

/** Below this many answers a lesson says too little to call it weak. */
export const MIN_ANSWERS = 3;
/** A lesson under this share of correct answers needs work. */
export const WEAK_BELOW = 0.75;

/**
 * Correct answers per lesson from everything this device knows: lesson bank
 * items, SAT-style practice, the diagnostic and the last few practice tests. A bank item
 * solved only after opening the solution counts as missed.
 */
export function skillTotals(
  progress: Progress,
  satSkill: Record<string, string>,
  examSkills: Record<string, Tally>[],
): SkillRow[] {
  const totals: Record<string, { correct: number; total: number }> = {};
  const add = (code: string, correct: number, total: number) => {
    const row = (totals[code] ??= { correct: 0, total: 0 });
    row.correct += correct;
    row.total += total;
  };
  for (const [code, rows] of Object.entries(progress.bank))
    for (const status of Object.values(rows)) add(code, status === "ok" ? 1 : 0, 1);
  for (const [id, status] of Object.entries(progress.sat)) {
    const code = satSkill[id];
    if (code) add(code, status === "ok" ? 1 : 0, 1);
  }
  for (const [code, right] of Object.entries(progress.diagnostic?.skills ?? {})) add(code, right, 1);
  for (const skills of examSkills) for (const [code, tally] of Object.entries(skills)) add(code, tally.correct, tally.total);
  return Object.entries(totals)
    .map(([code, row]) => ({ code, ...row, share: row.total ? row.correct / row.total : 0 }))
    .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
}

/** The weakest lessons first: lowest share, then the most evidence. */
export function weakSkills(rows: SkillRow[], limit = 6): SkillRow[] {
  return rows
    .filter((row) => row.total >= MIN_ANSWERS && row.share < WEAK_BELOW)
    .sort((a, b) => a.share - b.share || b.total - a.total)
    .slice(0, limit);
}
