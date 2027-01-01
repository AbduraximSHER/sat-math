/** Progress as plain data: types, cleaning and merging. Safe on the server. */
import { DEFAULT_GOAL, REVIEW_DAYS, isDayKey, type Days, type Review } from "@/lib/study";

/** What one browser remembers about its own work. Nothing is sent to a server. */
export type BankStatus = "ok" | "no" | "seen";
export type SatStatus = "ok" | "no";

/** Wrong tries before the solution may be opened. */
export const TRIES_BEFORE_SOLUTION = 2;

export type Progress = {
  /** Lessons the teacher or student marked as covered. */
  done: Record<string, true>;
  /**
   * Bank results per lesson: "ok" once solved, "no" while only wrong tries,
   * "seen" when the solution was opened before a correct answer.
   */
  bank: Record<string, Record<string, BankStatus>>;
  /** Wrong tries per lesson and item, for "show the solution after two tries". */
  tries: Record<string, Record<string, number>>;
  /** SAT-style practice results by question id: "ok" when the latest answer was right. */
  sat: Record<string, SatStatus>;
  /** Items to see again, keyed "b:<lesson>:<id>" or "s:<id>", with the day each is due. */
  review: Review;
  /** Questions answered per local day, for the daily goal and the streak. */
  days: Days;
  /** Questions a day the student aims for. */
  goal: number;
  /** The student's SAT date, "YYYY-MM-DD". */
  examDate?: string;
  /** The SAT Math score the student aims for, 200–800 in steps of 10. */
  target?: number;
  /** The lesson opened most recently, for "continue". */
  last?: string;
  /** The level test (/daraja): the level, the lesson to start from and earlier lessons to revise. Drives the daily plan. */
  placement?: { at: number; level: number; start: string | null; review: string[] };
  /** Result of the old 15-question diagnostic (removed; the level test replaced it): 1 for each lesson answered right, 0 for a miss. */
  diagnostic?: { at: number; form: number; skills: Record<string, 0 | 1> };
};

export const EMPTY_PROGRESS: Progress = { done: {}, bank: {}, tries: {}, sat: {}, review: {}, days: {}, goal: DEFAULT_GOAL };

export const isObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

/** A target score rounded to the SAT's steps of 10, or undefined when it is not a score. */
export function cleanTarget(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  const rounded = Math.round(value / 10) * 10;
  return rounded >= 200 && rounded <= 800 ? rounded : undefined;
}

function cleanDiagnostic(value: unknown): Progress["diagnostic"] {
  if (!isObject(value) || typeof value.at !== "number" || !Number.isFinite(value.at) || !isObject(value.skills)) return undefined;
  const skills: Record<string, 0 | 1> = {};
  for (const [code, result] of Object.entries(value.skills).slice(0, 60)) if (/^\d\.\d{1,2}$/.test(code) && (result === 0 || result === 1)) skills[code] = result;
  return Object.keys(skills).length ? { at: value.at, form: value.form === 2 ? 2 : 1, skills } : undefined;
}

const isCode = (value: unknown): value is string => typeof value === "string" && /^\d\.\d{1,2}$/.test(value);

function cleanPlacement(value: unknown): Progress["placement"] {
  if (!isObject(value) || typeof value.at !== "number" || !Number.isFinite(value.at)) return undefined;
  const level = value.level;
  if (typeof level !== "number" || !Number.isInteger(level) || level < 1 || level > 5) return undefined;
  return { at: value.at, level, start: isCode(value.start) ? value.start : null, review: Array.isArray(value.review) ? value.review.filter(isCode).slice(0, 30) : [] };
}

/** Accept stored or imported progress, dropping anything malformed. */
export function normalizeProgress(input: unknown): Progress {
  if (!isObject(input)) return EMPTY_PROGRESS;
  const done: Record<string, true> = {};
  if (isObject(input.done)) for (const [code, value] of Object.entries(input.done)) if (value === true) done[code] = true;
  const bank: Progress["bank"] = {};
  if (isObject(input.bank))
    for (const [code, rows] of Object.entries(input.bank)) {
      if (!isObject(rows)) continue;
      const clean: Record<string, BankStatus> = {};
      for (const [id, status] of Object.entries(rows)) if (status === "ok" || status === "no" || status === "seen") clean[id] = status;
      if (Object.keys(clean).length) bank[code] = clean;
    }
  const tries: Progress["tries"] = {};
  if (isObject(input.tries))
    for (const [code, rows] of Object.entries(input.tries)) {
      if (!isObject(rows)) continue;
      const clean: Record<string, number> = {};
      for (const [id, count] of Object.entries(rows))
        if (typeof count === "number" && Number.isFinite(count) && count > 0) clean[id] = Math.min(99, Math.floor(count));
      if (Object.keys(clean).length) tries[code] = clean;
    }
  const sat: Progress["sat"] = {};
  if (isObject(input.sat)) for (const [id, status] of Object.entries(input.sat)) if (status === "ok" || status === "no") sat[id] = status;
  const review: Review = {};
  if (isObject(input.review))
    for (const [key, entry] of Object.entries(input.review))
      if (isObject(entry) && isDayKey(entry.due) && typeof entry.step === "number" && entry.step >= 0 && entry.step < REVIEW_DAYS.length)
        review[key] = { step: Math.floor(entry.step), due: entry.due };
  const days: Days = {};
  if (isObject(input.days))
    for (const [day, count] of Object.entries(input.days))
      if (isDayKey(day) && typeof count === "number" && Number.isFinite(count) && count > 0) days[day] = Math.floor(count);
  const goal = typeof input.goal === "number" && input.goal >= 1 && input.goal <= 200 ? Math.floor(input.goal) : DEFAULT_GOAL;
  const progress: Progress = { done, bank, tries, sat, review, days, goal };
  if (isDayKey(input.examDate)) progress.examDate = input.examDate;
  const target = cleanTarget(input.target);
  if (target) progress.target = target;
  if (typeof input.last === "string") progress.last = input.last;
  const placement = cleanPlacement(input.placement);
  if (placement) progress.placement = placement;
  const diagnostic = cleanDiagnostic(input.diagnostic);
  if (diagnostic) progress.diagnostic = diagnostic;
  return progress;
}

/** Merge a backup into what this browser already has, keeping the better result per item. */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const rank: Record<BankStatus, number> = { no: 0, seen: 1, ok: 2 };
  const bank: Progress["bank"] = {};
  for (const source of [a.bank, b.bank])
    for (const [code, rows] of Object.entries(source)) {
      const target = (bank[code] = { ...(bank[code] ?? {}) });
      for (const [id, status] of Object.entries(rows))
        if (target[id] === undefined || rank[status] > rank[target[id]]) target[id] = status;
    }
  const tries: Progress["tries"] = {};
  for (const source of [a.tries, b.tries])
    for (const [code, rows] of Object.entries(source)) {
      const target = (tries[code] = { ...(tries[code] ?? {}) });
      for (const [id, count] of Object.entries(rows)) target[id] = Math.max(target[id] ?? 0, count);
    }
  const sat: Progress["sat"] = { ...b.sat };
  for (const [id, status] of Object.entries(a.sat)) if (status === "ok" || sat[id] === undefined) sat[id] = status;
  // The earlier review step is the cautious one: keep seeing the item until both copies agree.
  const review: Review = { ...b.review };
  for (const [key, entry] of Object.entries(a.review))
    if (!review[key] || entry.step < review[key].step || (entry.step === review[key].step && entry.due < review[key].due)) review[key] = entry;
  const days: Days = { ...b.days };
  for (const [day, count] of Object.entries(a.days)) days[day] = Math.max(days[day] ?? 0, count);
  const merged: Progress = { done: { ...a.done, ...b.done }, bank, tries, sat, review, days, goal: a.goal };
  const examDate = a.examDate ?? b.examDate;
  if (examDate) merged.examDate = examDate;
  const target = a.target ?? b.target;
  if (target) merged.target = target;
  const last = a.last ?? b.last;
  if (last) merged.last = last;
  const placement = (a.placement?.at ?? 0) >= (b.placement?.at ?? 0) ? a.placement : b.placement;
  if (placement) merged.placement = placement;
  const diagnostic = (a.diagnostic?.at ?? 0) >= (b.diagnostic?.at ?? 0) ? a.diagnostic : b.diagnostic;
  if (diagnostic) merged.diagnostic = diagnostic;
  return merged;
}
