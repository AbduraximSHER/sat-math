import { NextRequest, NextResponse } from "next/server";
import { MAX_ANSWER_LENGTH, checkAnswer } from "@/lib/answer-check";
import { exams, findForm, secondModule, type Domain, type ExamItem, type Route } from "@/lib/exam";
import { examKeys, type ExamKey } from "@/lib/exam-keys";
import { estimateScore, routeFor } from "@/lib/exam-score";
import { NO_STORE } from "@/lib/teacher";

export const dynamic = "force-dynamic";

type Answers = Record<string, string>;
export type ItemResult = {
  result: "correct" | "incorrect" | "blank";
  given: string;
  answer: string;
  solutionEn: string;
  solutionUz: string;
};

function readAnswers(value: unknown): Answers {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Answers = {};
  for (const [id, text] of Object.entries(value)) if (typeof text === "string") out[id] = text.slice(0, MAX_ANSWER_LENGTH + 1);
  return out;
}

function grade(item: ExamItem, key: ExamKey, given: string): ItemResult["result"] {
  if (!given.trim()) return "blank";
  if (item.type === "mc") return given.trim().toUpperCase() === key.correct ? "correct" : "incorrect";
  if (!key.check) return "incorrect";
  const verdict = checkAnswer(key.check, given);
  // The SAT accepts any equivalent value; an unreduced fraction still counts.
  return verdict.result === "correct" || (verdict.result === "format" && verdict.hint === "simplify") ? "correct" : "incorrect";
}

function countCorrect(items: ExamItem[], keys: Record<string, ExamKey>, answers: Answers): number {
  return items.filter((item) => grade(item, keys[item.id], answers[item.id] ?? "") === "correct").length;
}

/**
 * The full practice test.
 *
 * { form, step: "route", m1 }            → { route }       which module 2 comes next; no answers leak
 * { form, step: "finish", m1, m2 }       → score, per-question results with solutions, domain totals
 */
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400, headers: NO_STORE });
  }
  const formNumber = Number(body?.form);
  const form = findForm(formNumber);
  const keys = examKeys(formNumber);
  if (!form || !keys) return NextResponse.json({ error: "unknown form" }, { status: 404, headers: NO_STORE });

  const m1 = readAnswers(body.m1);
  const m1Correct = countCorrect(form.modules.m1, keys, m1);
  const route: Route = routeFor(m1Correct, exams.hardThreshold);

  if (body.step === "route") return NextResponse.json({ route }, { headers: NO_STORE });
  if (body.step !== "finish") return NextResponse.json({ error: "unknown step" }, { status: 400, headers: NO_STORE });

  const m2 = readAnswers(body.m2);
  const m2Items = form.modules[secondModule(route)];
  const results: Record<string, ItemResult> = {};
  const domains: Record<string, { correct: number; total: number }> = {};
  const skills: Record<string, { correct: number; total: number }> = {};
  let m2Correct = 0;
  for (const [items, answers, isSecond] of [
    [form.modules.m1, m1, false],
    [m2Items, m2, true],
  ] as const) {
    for (const item of items) {
      const key = keys[item.id];
      const given = answers[item.id] ?? "";
      const result = grade(item, key, given);
      results[item.id] = { result, given, answer: key.answer, solutionEn: key.solutionEn, solutionUz: key.solutionUz };
      const domain = (domains[item.domain as Domain] ??= { correct: 0, total: 0 });
      const skill = (skills[item.skill] ??= { correct: 0, total: 0 });
      domain.total += 1;
      skill.total += 1;
      if (result === "correct") {
        domain.correct += 1;
        skill.correct += 1;
        if (isSecond) m2Correct += 1;
      }
    }
  }
  const score = estimateScore(route, m1Correct, m2Correct, exams.hardThreshold);
  return NextResponse.json({ route, m1Correct, m2Correct, score, results, domains, skills }, { headers: NO_STORE });
}
