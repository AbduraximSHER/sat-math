/**
 * How well a lesson is mastered, from the bank questions answered on this
 * device. Unlike a plain share of correct answers it:
 *  - counts harder questions more (SAT level 2, medium 1.5, easy 1);
 *  - gives full credit only for a correct answer on the first try, 0.6 for one
 *    that took more tries, almost none for a solution that was only read;
 *  - halves the credit of an item that is due for review today (not yet
 *    remembered);
 *  - stays low until there is enough evidence, so three lucky answers do not
 *    look like mastery.
 * Pure functions over the progress data: safe on the server too.
 */
import type { Progress } from "@/lib/progress-data";

export type LevelId = "oson" | "orta" | "sat";
export const LEVELS: readonly LevelId[] = ["oson", "orta", "sat"];
export const LEVEL_WEIGHT: Record<LevelId, number> = { oson: 1, orta: 1.5, sat: 2 };

/** Bank ids run 001–100: 1–40 easy, 41–80 medium, 81–100 SAT style. */
export function levelOfId(id: string): LevelId {
  const n = Number(id);
  return n <= 40 ? "oson" : n <= 80 ? "orta" : "sat";
}

/** Evidence (in weight units) at which a score is taken at face value. */
const FULL_EVIDENCE = 14;

export type Stage = "new" | "starting" | "learning" | "solid" | "mastered";
export const STAGE_LABEL_EN: Record<Stage, string> = { new: "Not started", starting: "Starting", learning: "Learning", solid: "Solid", mastered: "Mastered" };
export const STAGE_LABEL: Record<Stage, string> = {
  new: "Boshlanmagan",
  starting: "Boshlang'ich",
  learning: "O'rganilmoqda",
  solid: "Mustahkam",
  mastered: "O'zlashtirildi",
};

export type Mastery = {
  code: string;
  /** 0–1, including the evidence factor. */
  score: number;
  /** 0–1, accuracy alone over the questions tried. */
  accuracy: number;
  attempted: number;
  solved: number;
  byLevel: Record<LevelId, { attempted: number; accuracy: number }>;
  stage: Stage;
};

export function itemCredit(status: string | undefined, tries: number): number {
  if (status === "ok") return tries === 0 ? 1 : tries === 1 ? 0.6 : 0.45;
  if (status === "seen") return 0.1;
  return 0;
}

export function lessonMastery(progress: Progress, code: string, today: string): Mastery {
  const bank = progress.bank[code] ?? {};
  const tries = progress.tries[code] ?? {};
  const acc: Record<LevelId, { credit: number; weight: number; attempted: number }> = {
    oson: { credit: 0, weight: 0, attempted: 0 },
    orta: { credit: 0, weight: 0, attempted: 0 },
    sat: { credit: 0, weight: 0, attempted: 0 },
  };
  let solved = 0;
  for (const [id, status] of Object.entries(bank)) {
    const level = levelOfId(id);
    let credit = itemCredit(status, tries[id] ?? 0);
    const due = progress.review[`b:${code}:${id}`];
    if (due && due.due <= today) credit *= 0.5;
    const row = acc[level];
    row.credit += credit * LEVEL_WEIGHT[level];
    row.weight += LEVEL_WEIGHT[level];
    row.attempted += 1;
    if (status === "ok") solved += 1;
  }
  const credit = LEVELS.reduce((sum, level) => sum + acc[level].credit, 0);
  const weight = LEVELS.reduce((sum, level) => sum + acc[level].weight, 0);
  const attempted = LEVELS.reduce((sum, level) => sum + acc[level].attempted, 0);
  const accuracy = weight ? credit / weight : 0;
  const score = accuracy * Math.min(1, weight / FULL_EVIDENCE);
  const byLevel = Object.fromEntries(
    LEVELS.map((level) => [level, { attempted: acc[level].attempted, accuracy: acc[level].weight ? acc[level].credit / acc[level].weight : 0 }]),
  ) as Mastery["byLevel"];
  let stage: Stage;
  if (attempted === 0) stage = "new";
  else if (score < 0.35) stage = "starting";
  else if (score < 0.65) stage = "learning";
  else if (score >= 0.85 && byLevel.sat.attempted >= 4 && byLevel.sat.accuracy >= 0.7) stage = "mastered";
  else stage = "solid";
  return { code, score, accuracy, attempted, solved, byLevel, stage };
}
