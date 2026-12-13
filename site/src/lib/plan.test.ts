import { describe, expect, it } from "vitest";
import { nextLesson } from "@/lib/plan";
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
