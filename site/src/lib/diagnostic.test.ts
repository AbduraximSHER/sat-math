import { describe, expect, it } from "vitest";
import { checkAnswer } from "@/lib/answer-check";
import { blockScores, diagnostic, diagnosticItems, nextForm, skillsOf } from "@/lib/diagnostic";
import { diagnosticKeys } from "@/lib/diagnostic-keys";
import { exams } from "@/lib/exam";
import { itemResult } from "@/lib/exam-grade";
import { allLessons } from "@/lib/guide";
import { skillTotals } from "@/lib/insights";
import { dailyPlan, openGaps } from "@/lib/plan";
import { EMPTY_PROGRESS, mergeProgress, normalizeProgress, type Progress } from "@/lib/progress-data";

const order = allLessons().map(({ lesson }) => lesson.code);
const titles = Object.fromEntries(order.map((code) => [code, code]));
const taken = (skills: Record<string, 0 | 1>): Progress => ({ ...EMPTY_PROGRESS, diagnostic: { at: 1, form: 1, skills } });
const plan = (progress: Progress) => dailyPlan({ progress, today: "2026-12-23", weak: [], order, titles, lastTestDay: null });

describe("diagnostic questions", () => {
  it("asks about 15 different lessons, three in each part, in teaching order", () => {
    for (const items of diagnostic.forms) {
      const codes = items.map((item) => item.skill);
      expect(new Set(codes).size).toBe(15);
      for (const code of codes) expect(order).toContain(code);
      expect(diagnostic.blocks.map((block) => items.filter((item) => item.domain === block.id).length)).toEqual([3, 3, 3, 3, 3]);
      const starts = codes.map((code) => order.indexOf(code));
      expect(starts).toEqual([...starts].sort((a, b) => a - b));
    }
  });
  it("has a key that passes its own check, and keeps answers out of the public file", () => {
    for (const items of [1, 2].map((form) => diagnosticItems(form)!))
      for (const item of items) {
        const key = diagnosticKeys[item.id];
        expect(itemResult(item, key, item.type === "mc" ? key.correct! : key.answer).result, item.id).toBe("correct");
        if (item.type === "spr") expect(checkAnswer(key.check!, key.answer)).toEqual({ result: "correct" });
        else expect(item.choices!.find((choice) => choice.letter === key.correct)!.en).toBe(key.answer);
      }
    expect(JSON.stringify(diagnostic)).not.toMatch(/"(answer|correct|solutionEn|check)"/);
  });
  it("shares no question with the practice tests", () => {
    const used = new Set(exams.forms.flatMap((form) => Object.values(form.modules).flat()).map((item) => item.promptEn + (item.altEn ?? "")));
    for (const item of diagnostic.forms.flat()) expect(used.has(item.promptEn + (item.altEn ?? "")), item.id).toBe(false);
  });
});

describe("diagnostic result", () => {
  it("scores lessons and parts, blanks as missed", () => {
    const items = diagnosticItems(1)!;
    const skills = skillsOf(1, { [items[0].id]: { result: "correct" }, [items[1].id]: { result: "blank" } });
    expect(skills["0.1"]).toBe(1);
    expect(skills["1.4"]).toBe(0);
    expect(blockScores(1, skills)[0]).toMatchObject({ id: "base", correct: 1, total: 3 });
    expect([nextForm(), nextForm(1), nextForm(2)]).toEqual([1, 2, 1]);
  });
  it("starts with the first missed lesson and drops it once it is covered", () => {
    const progress = taken({ "0.1": 1, "2.6": 0, "1.8": 0 });
    expect(openGaps(progress, order)).toEqual(["1.8", "2.6"]);
    expect(openGaps({ ...progress, done: { "1.8": true } }, order)).toEqual(["2.6"]);
    const solved = Object.fromEntries(Array.from({ length: 8 }, (_, index) => [`00${index}`, "ok" as const]));
    expect(openGaps({ ...progress, bank: { "1.8": solved } }, order)).toEqual(["2.6"]);
    expect(openGaps(EMPTY_PROGRESS, order)).toEqual([]);
  });
  it("leads the plan: the test for a new student, the first gap after it", () => {
    expect(plan(EMPTY_PROGRESS)[0]).toMatchObject({ kind: "diagnostic", href: "/diagnostika" });
    const after = plan(taken({ "0.1": 1, "1.8": 0 }));
    expect(after.map((task) => task.kind)).toEqual(["gap"]);
    expect(after[0].href).toBe("/dars/1.8");
    expect(plan({ ...EMPTY_PROGRESS, last: "2.2", bank: { "2.2": { "001": "ok" } } }).some((task) => task.kind === "diagnostic")).toBe(false);
  });
  it("counts as one answer per lesson in the weak-topic totals", () => {
    expect(skillTotals(taken({ "1.8": 0 }), {}, [])).toEqual([{ code: "1.8", correct: 0, total: 1, share: 0 }]);
  });
  it("is cleaned when stored and keeps the newer one when merged", () => {
    expect(normalizeProgress({ diagnostic: { at: 5, form: 1, skills: { "1.8": 0, "2.6": 1, x: 1, "3.1": 4 } } }).diagnostic).toEqual({ at: 5, form: 1, skills: { "1.8": 0, "2.6": 1 } });
    expect(normalizeProgress({ diagnostic: { at: "5", skills: {} } }).diagnostic).toBeUndefined();
    const newer: Progress = { ...taken({ "1.8": 1 }), diagnostic: { at: 9, form: 2, skills: { "1.8": 1 } } };
    expect(mergeProgress(taken({ "1.8": 0 }), newer).diagnostic?.at).toBe(9);
    expect(mergeProgress(newer, EMPTY_PROGRESS).diagnostic?.at).toBe(9);
  });
});
