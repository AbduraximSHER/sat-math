import { describe, expect, it } from "vitest";
import type { ExamItem } from "@/lib/exam";
import { sameAnswer } from "@/lib/exam-retry";

const spr = { type: "spr" } as ExamItem;
const mc = { type: "mc", choices: [{ letter: "A", en: "4", uz: "4" }, { letter: "B", en: "7/2", uz: "7/2" }] } as ExamItem;

describe("sameAnswer", () => {
  it("accepts equal numbers in any form", () => {
    expect(sameAnswer(spr, "-6", "−6")).toBe(true);
    expect(sameAnswer(spr, "3.5", "7/2")).toBe(true);
    expect(sameAnswer(spr, " 14/4 ", "3.5")).toBe(true);
    expect(sameAnswer(spr, "6", "−6")).toBe(false);
  });
  it("matches answers with pi", () => {
    expect(sameAnswer(spr, "4pi", "4π")).toBe(true);
    expect(sameAnswer(spr, "4 π", "4π")).toBe(true);
    expect(sameAnswer(spr, "", "π")).toBe(false);
  });
  it("compares a picked choice by its text", () => {
    expect(sameAnswer(mc, "B", "7/2")).toBe(true);
    expect(sameAnswer(mc, "A", "7/2")).toBe(false);
  });
});
