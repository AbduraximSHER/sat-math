/**
 * Lessons that open one after another. The teacher turns this on per class and
 * picks the lesson to start from; earlier lessons stay open for revision.
 * Pure functions, safe on the server and in the browser.
 *
 * This guides students, it is not a secret: the lessons themselves are public.
 */
import type { Progress } from "@/lib/progress-data";

/** The gated lessons in teaching order, from the start lesson on. */
export type Gate = { lessons: string[] };

/** Every lesson bank has this many questions (checked in gate.test.ts). */
export const BANK_SIZE = 100;

export type LessonWork = { read: boolean; finished: number; total: number; complete: boolean };

/**
 * A lesson is complete when the student marked it as covered and finished every
 * bank question. A question counts once it is solved, or once its solution was
 * opened after two wrong tries: such a question can never become "ok" again, so
 * asking for "ok" alone would lock the student out for good.
 */
export function lessonWork(progress: Progress, code: string): LessonWork {
  const finished = Object.values(progress.bank[code] ?? {}).filter((status) => status === "ok" || status === "seen").length;
  const read = Boolean(progress.done[code]);
  return { read, finished: Math.min(finished, BANK_SIZE), total: BANK_SIZE, complete: read && finished >= BANK_SIZE };
}

/** The lesson the student is on: the first gated one not complete, or null when all are. */
export function currentLesson(gate: Gate | null, progress: Progress): string | null {
  return gate?.lessons.find((code) => !lessonWork(progress, code).complete) ?? null;
}

export function isLocked(gate: Gate | null, progress: Progress, code: string): boolean {
  const current = currentLesson(gate, progress);
  return Boolean(gate && current) && gate!.lessons.indexOf(code) > gate!.lessons.indexOf(current!);
}

/** The gate that starts at `start`, or null when there is no such lesson. */
export function gateFrom(start: string | null | undefined, order: string[]): Gate | null {
  const at = start ? order.indexOf(start) : -1;
  return at < 0 ? null : { lessons: order.slice(at) };
}

/** Accept a stored gate, dropping anything malformed. */
export function normalizeGate(input: unknown): Gate | null {
  const lessons = (input as { lessons?: unknown } | null)?.lessons;
  return Array.isArray(lessons) && lessons.length > 0 && lessons.every((code) => typeof code === "string") ? { lessons } : null;
}
