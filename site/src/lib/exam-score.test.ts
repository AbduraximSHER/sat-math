import { describe, expect, it } from "vitest";
import { exams, findForm } from "@/lib/exam";
import { estimateScore, routeFor } from "@/lib/exam-score";

const T = exams.hardThreshold;

describe("score estimate", () => {
  it("a perfect test is 800 and an empty one 200", () => {
    expect(estimateScore("hard", 22, 22, T).point).toBe(800);
    expect(estimateScore("easy", 0, 0, T).point).toBe(200);
  });

  it("the easier module 2 cannot reach 600", () => {
    expect(estimateScore("easy", T - 1, 22, T).point).toBeLessThan(600);
  });

  it("more correct answers never lower the score", () => {
    for (const route of ["hard", "easy"] as const) {
      const first = route === "hard" ? T : 0;
      const last = route === "hard" ? 22 : T - 1;
      for (let m1 = first; m1 <= last; m1 += 1)
        for (let m2 = 0; m2 < 22; m2 += 1) {
          expect(estimateScore(route, m1, m2 + 1, T).point).toBeGreaterThanOrEqual(estimateScore(route, m1, m2, T).point);
          if (m1 < last) expect(estimateScore(route, m1 + 1, m2, T).point).toBeGreaterThanOrEqual(estimateScore(route, m1, m2, T).point);
        }
    }
  });

  it("gives a range of whole tens inside 200–800", () => {
    const { low, high, point } = estimateScore("hard", 18, 12, T);
    expect(point % 10).toBe(0);
    expect(low).toBeLessThanOrEqual(point);
    expect(high).toBeGreaterThanOrEqual(point);
    expect(low).toBeGreaterThanOrEqual(200);
    expect(high).toBeLessThanOrEqual(800);
  });

  it("routes by the module 1 threshold", () => {
    expect(routeFor(T, T)).toBe("hard");
    expect(routeFor(T - 1, T)).toBe("easy");
  });
});

describe("exam data", () => {
  it("has three forms with three 22-question modules each", () => {
    expect(exams.forms).toHaveLength(3);
    for (const form of exams.forms)
      for (const key of ["m1", "m2-hard", "m2-easy"] as const) {
        expect(form.modules[key]).toHaveLength(22);
        expect(form.modules[key].filter((item) => item.type === "spr")).toHaveLength(6);
      }
    expect(findForm(1)?.form).toBe(1);
  });

  it("keeps answers out of the public file", () => {
    const text = JSON.stringify(exams);
    for (const field of ["\"answer\"", "\"correct\"", "\"solutionEn\"", "\"check\""]) expect(text).not.toContain(field);
  });
});
