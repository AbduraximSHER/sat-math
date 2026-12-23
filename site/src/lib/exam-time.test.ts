import { describe, expect, it } from "vitest";
import { exams } from "@/lib/exam";
import type { ExamItemResult } from "@/lib/exam-history";
import { clockText, timeSummary, toSeconds } from "@/lib/exam-time";
import { withFigureText } from "@/lib/exam-text";

const row = (result: ExamItemResult["result"]) => ({ result }) as ExamItemResult;

describe("timeSummary", () => {
  const results = { a: row("correct"), b: row("incorrect"), c: row("incorrect"), d: row("correct"), e: row("blank"), f: row("correct") };
  it("compares right and missed questions and names the slow ones", () => {
    expect(timeSummary({ a: 60, b: 300, c: 10, d: 80, e: 50, f: 0 }, results)).toEqual({
      average: 100,
      averageCorrect: 70,
      averageMissed: 120,
      slowest: [{ id: "b", seconds: 300, correct: false }],
      rushed: 1,
    });
  });
  it("says nothing about tests without times", () => {
    expect(timeSummary(undefined, results)).toBeNull();
  });
  it("formats seconds", () => {
    expect(clockText(95)).toBe("1:35");
    expect(clockText(8)).toBe("0:08");
    expect(toSeconds({ a: 1499, b: 61_000 })).toEqual({ a: 1, b: 61 });
  });
});

describe("figure questions", () => {
  const items = exams.forms.flatMap((form) => Object.values(form.modules).flat());
  it("has one in every domain of every module, each with a description in both languages", () => {
    for (const form of exams.forms)
      for (const items of Object.values(form.modules)) {
        const drawn = items.filter((item) => item.figure);
        expect(new Set(drawn.map((item) => item.domain)).size).toBe(4);
        for (const item of drawn) expect(item.altEn && item.altUz, item.id).toBeTruthy();
      }
  });
  it("never repeats a question across the tests", () => {
    const texts = items.map((item) => item.promptEn + (item.altEn ?? ""));
    expect(new Set(texts).size).toBe(texts.length);
  });
  it("puts the description into the question for clients that show text only", () => {
    const flat = withFigureText(exams).forms.flatMap((form) => Object.values(form.modules).flat());
    const drawn = items.findIndex((item) => item.figure);
    expect(flat[drawn].promptEn).toBe(`${items[drawn].promptEn}\n[Figure: ${items[drawn].altEn}]`);
    expect(flat.filter((item, index) => item.promptEn !== items[index].promptEn)).toHaveLength(items.filter((item) => item.figure).length);
  });
});
