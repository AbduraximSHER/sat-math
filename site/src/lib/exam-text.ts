import type { ExamData, ExamItem } from "@/lib/exam";

const flatten = (item: ExamItem): ExamItem =>
  item.figure ? { ...item, promptEn: `${item.promptEn}\n[Figure: ${item.altEn}]`, promptUz: `${item.promptUz}\n[Rasm: ${item.altUz}]` } : item;

/** The tests for a client that cannot draw figures (the Android app): the description becomes part of the question. */
export function withFigureText(data: ExamData): ExamData {
  return {
    ...data,
    forms: data.forms.map((form) => ({
      ...form,
      modules: Object.fromEntries(Object.entries(form.modules).map(([key, items]) => [key, items.map(flatten)])) as typeof form.modules,
    })),
  };
}
