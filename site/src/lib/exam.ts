import raw from "../../data/exams.json";
import type { Choice } from "@/lib/guide";

export type ModuleKey = "m1" | "m2-hard" | "m2-easy";
export type Route = "hard" | "easy";
export type Domain = "algebra" | "advanced" | "data" | "geometry";

export type ExamItem = {
  id: string;
  number: number;
  domain: Domain;
  /** The lesson that teaches this skill, e.g. "2.6". */
  skill: string;
  level: number;
  type: "mc" | "spr";
  promptEn: string;
  promptUz: string;
  /** File name of the drawing under /figures/exam, with a description that is enough to solve the question. */
  figure?: string;
  altEn?: string;
  altUz?: string;
  choices?: Choice[];
};

export type ExamForm = { form: number; modules: Record<ModuleKey, ExamItem[]> };

export type ExamData = {
  minutes: number;
  hardThreshold: number;
  domains: Record<Domain, { en: string; uz: string }>;
  forms: ExamForm[];
};

export const exams = raw as ExamData;

export function findForm(form: number): ExamForm | undefined {
  return exams.forms.find((row) => row.form === form);
}

export const secondModule = (route: Route): ModuleKey => (route === "hard" ? "m2-hard" : "m2-easy");
