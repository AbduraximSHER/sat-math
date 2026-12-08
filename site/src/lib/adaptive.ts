/**
 * Adaptive practice: the question level follows the student. Three correct
 * answers in a row (first try) move up a level, two wrong ones in a row move
 * down. Pure functions; the practice page keeps the state.
 */
import { LEVELS, levelOfId, type LevelId, type Mastery } from "@/lib/mastery";

export type AdaptiveState = { level: LevelId; run: number };

const UP_AFTER = 3;
const DOWN_AFTER = 2;

/** Where to start in a lesson: the first level that is not yet shown to be comfortable. */
export function startLevel(mastery: Mastery): LevelId {
  for (const level of LEVELS) {
    const row = mastery.byLevel[level];
    if (row.attempted < 4 || row.accuracy < 0.75) return level;
  }
  return "sat";
}

/** One answer (first try of a question) moves the state. A skipped question does not call this. */
export function adaptiveStep(state: AdaptiveState, correct: boolean): AdaptiveState {
  const run = correct ? (state.run > 0 ? state.run + 1 : 1) : state.run < 0 ? state.run - 1 : -1;
  const index = LEVELS.indexOf(state.level);
  if (run >= UP_AFTER && index < LEVELS.length - 1) return { level: LEVELS[index + 1], run: 0 };
  if (run <= -DOWN_AFTER && index > 0) return { level: LEVELS[index - 1], run: 0 };
  return { level: state.level, run };
}

/**
 * Put the best next question first: the earliest one at the wanted level, else
 * at the nearest level (easier first on a tie). The rest keep their order.
 */
export function promote<T extends { id: string }>(items: T[], level: LevelId): T[] {
  if (items.length < 2) return items;
  const target = LEVELS.indexOf(level);
  let best = -1;
  let bestDistance = Infinity;
  items.forEach((item, position) => {
    const index = LEVELS.indexOf(levelOfId(item.id));
    const distance = Math.abs(index - target) + (index > target ? 0.5 : 0);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = position;
    }
  });
  if (best <= 0) return items;
  return [items[best], ...items.slice(0, best), ...items.slice(best + 1)];
}
