import { MAX_ANSWER_LENGTH, checkAnswer } from "@/lib/answer-check";
import type { ExamItem } from "@/lib/exam";
import type { ExamItemResult } from "@/lib/exam-history";
import type { ExamKey } from "@/lib/exam-keys";

/** Answers from a request body: strings only, cut to a sane length. */
export function readAnswers(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, string> = {};
  for (const [id, text] of Object.entries(value)) if (typeof text === "string") out[id] = text.slice(0, MAX_ANSWER_LENGTH + 1);
  return out;
}

export function grade(item: ExamItem, key: ExamKey, given: string): ExamItemResult["result"] {
  if (!given.trim()) return "blank";
  if (item.type === "mc") return given.trim().toUpperCase() === key.correct ? "correct" : "incorrect";
  if (!key.check) return "incorrect";
  const verdict = checkAnswer(key.check, given);
  // The SAT accepts any equivalent value; an unreduced fraction still counts.
  return verdict.result === "correct" || (verdict.result === "format" && verdict.hint === "simplify") ? "correct" : "incorrect";
}

/** One graded question with everything the review shows. */
export function itemResult(item: ExamItem, key: ExamKey, given: string): ExamItemResult {
  return { result: grade(item, key, given), given, answer: key.answer, solutionEn: key.solutionEn, solutionUz: key.solutionUz };
}
