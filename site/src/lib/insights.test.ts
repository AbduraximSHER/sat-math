import { describe, expect, it } from "vitest";
import { skillTotals, weakSkills } from "@/lib/insights";
import type { Progress } from "@/lib/progress";

const base: Progress = { done: {}, bank: {}, tries: {}, sat: {}, review: {}, days: {}, goal: 10 };

describe("weak skills", () => {
  it("adds bank, SAT practice and test results per lesson", () => {
    const progress: Progress = {
      ...base,
      bank: { "2.6": { "001": "ok", "002": "no", "003": "seen" }, "1.1": { "001": "ok" } },
      sat: { "slope-11": "ok", "slope-12": "no", "trig-11": "no" },
    };
    const rows = skillTotals(progress, { "slope-11": "2.6", "slope-12": "2.6", "trig-11": "5.5" }, [{ "2.6": { correct: 1, total: 2 } }]);
    expect(rows.find((row) => row.code === "2.6")).toMatchObject({ correct: 3, total: 7 });
    expect(rows.find((row) => row.code === "5.5")).toMatchObject({ correct: 0, total: 1 });
    expect(rows.map((row) => row.code)).toEqual(["1.1", "2.6", "5.5"]);
  });

  it("names only lessons with enough answers and a low share", () => {
    const rows = [
      { code: "1.1", correct: 0, total: 2, share: 0 },
      { code: "2.6", correct: 3, total: 7, share: 3 / 7 },
      { code: "3.1", correct: 1, total: 4, share: 0.25 },
      { code: "4.1", correct: 9, total: 10, share: 0.9 },
    ];
    expect(weakSkills(rows).map((row) => row.code)).toEqual(["3.1", "2.6"]);
  });
});
