import { describe, expect, it } from "vitest";
import { dailyPlan, nextLesson } from "@/lib/plan";
import { EMPTY_PROGRESS, type Progress } from "@/lib/progress-data";

const order = ["0.1", "1.1", "2.1", "2.2", "2.3", "3.1"];
const titles = Object.fromEntries(order.map((code) => [code, `Dars ${code}`]));
const at = (extra: Partial<Progress>): Progress => ({ ...EMPTY_PROGRESS, ...extra });

describe("nextLesson", () => {
  it("starts at the first lesson on a new device", () => {
    expect(nextLesson(at({}), order, titles)).toBe("0.1");
  });
  it("keeps the lesson the student opened last when it is not done", () => {
    expect(nextLesson(at({ last: "2.2" }), order, titles)).toBe("2.2");
  });
  it("moves on after the last lesson once it is done, not back to the start", () => {
    expect(nextLesson(at({ last: "2.2", done: { "2.2": true } }), order, titles)).toBe("2.3");
  });
  it("skips a lesson already in the plan as weak", () => {
    expect(nextLesson(at({ last: "2.2" }), order, titles, new Set(["2.2"]))).toBe("2.3");
  });
  it("falls back to the first unfinished lesson when everything after is done", () => {
    expect(nextLesson(at({ last: "3.1", done: { "3.1": true } }), order, titles)).toBe("0.1");
  });
});

describe("dailyPlan while the teacher keeps tests closed", () => {
  const today = "2027-01-04";
  const review = { "bank:2.1:001": { step: 0, due: "2027-01-01" } } as unknown as Progress["review"];
  const weak = [{ code: "2.1", share: 0.4, total: 10, correct: 4 }] as unknown as Parameters<typeof dailyPlan>[0]["weak"];
  const plan = (progress: Progress, closed: boolean, rows = weak) => dailyPlan({ progress, today, weak: rows, order, titles, lastTestDay: null, closed });

  it("sends a new student to the first lesson, not to the closed diagnostic", () => {
    expect(plan(at({}), false, []).map((task) => task.kind)).toEqual(["diagnostic", "next"]);
    expect(plan(at({}), true, []).map((task) => task.href)).toEqual(["/dars/0.1"]);
  });
  it("links only to lessons", () => {
    const progress = at({ last: "2.2", review, examDate: "2027-01-20" });
    expect(plan(progress, false).some((task) => !task.href.startsWith("/dars/"))).toBe(true);
    const closed = plan(progress, true);
    expect(closed.length).toBeGreaterThan(0);
    expect(closed.every((task) => task.href.startsWith("/dars/"))).toBe(true);
  });
});
