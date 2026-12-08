import "server-only";
import raw from "../../data/exams-keys.json";
import type { CheckSpec } from "@/lib/answer-check";

export type ExamKey = {
  answer: string;
  solutionEn: string;
  solutionUz: string;
  correct?: string;
  check?: CheckSpec;
};

const keys = raw as { forms: Record<string, Record<string, ExamKey>> };

export function examKeys(form: number): Record<string, ExamKey> | undefined {
  return keys.forms[String(form)];
}
