import raw from "../../data/diagnostic.json";
import type { ExamItem } from "@/lib/exam";
import type { ExamItemResult } from "@/lib/exam-history";

/** The short first test: 15 questions, one lesson each, three for every part of the course. */
export type DiagnosticItem = Omit<ExamItem, "domain"> & { domain: string };
export type DiagnosticBlock = { id: string; en: string; uz: string };

export const diagnostic = raw as unknown as { blocks: DiagnosticBlock[]; forms: DiagnosticItem[][] };

/** The questions as test items; their "domain" is a part of the course and is used only here. */
export function diagnosticItems(form: number): ExamItem[] | undefined {
  return diagnostic.forms[form - 1] as unknown as ExamItem[] | undefined;
}

/** A second try gets the other version. */
export const nextForm = (last?: number): number => (last ? (last % diagnostic.forms.length) + 1 : 1);

/** 1 for a lesson whose question was right, 0 otherwise. */
export function skillsOf(form: number, results: Record<string, Pick<ExamItemResult, "result">>): Record<string, 0 | 1> {
  return Object.fromEntries((diagnosticItems(form) ?? []).map((item) => [item.skill, results[item.id]?.result === "correct" ? 1 : 0]));
}

export function blockScores(form: number, skills: Record<string, 0 | 1>): (DiagnosticBlock & { correct: number; total: number })[] {
  const items = diagnostic.forms[form - 1] ?? [];
  return diagnostic.blocks.map((block) => {
    const own = items.filter((item) => item.domain === block.id);
    return { ...block, correct: own.filter((item) => skills[item.skill] === 1).length, total: own.length };
  });
}
