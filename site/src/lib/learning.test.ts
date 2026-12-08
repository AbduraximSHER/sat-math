import { describe, expect, it } from "vitest";
import { adaptiveStep, promote, startLevel } from "@/lib/adaptive";
import { levelOfId, lessonMastery } from "@/lib/mastery";
import { dailyPlan, reviewCap } from "@/lib/plan";
import { normalizeProgress, type Progress } from "@/lib/progress-data";

const TODAY = "2026-12-08";
const progress = (extra: Record<string, unknown> = {}): Progress => normalizeProgress({ goal: 10, ...extra });

describe("mastery", () => {
  it("reads the level from the bank id", () => {
    expect([levelOfId("001"), levelOfId("040"), levelOfId("041"), levelOfId("080"), levelOfId("081"), levelOfId("100")]).toEqual([
      "oson", "oson", "orta", "orta", "sat", "sat",
    ]);
  });

  it("is new before any answer", () => {
    const m = lessonMastery(progress(), "2.6", TODAY);
    expect(m).toMatchObject({ attempted: 0, score: 0, stage: "new" });
  });

  it("does not call a few lucky answers mastery", () => {
    const rows = Object.fromEntries(["081", "082", "083"].map((id) => [id, "ok"]));
    const m = lessonMastery(progress({ bank: { "2.6": rows } }), "2.6", TODAY);
    expect(m.accuracy).toBe(1);
    expect(m.score).toBeLessThan(0.5);
    expect(m.stage).not.toBe("mastered");
  });

  it("counts a first-try answer more than one that took tries, and a read solution barely", () => {
    const base = { "2.6": { "001": "ok", "002": "ok", "003": "seen" } };
    const first = lessonMastery(progress({ bank: base }), "2.6", TODAY).accuracy;
    const retried = lessonMastery(progress({ bank: base, tries: { "2.6": { "001": 2, "002": 1 } } }), "2.6", TODAY).accuracy;
    expect(first).toBeGreaterThan(retried);
    expect(first).toBeCloseTo((1 + 1 + 0.1) / 3, 5);
  });

  it("weights SAT-level questions more and halves items due for review", () => {
    const bank = { "2.6": { "001": "ok", "090": "no" } };
    expect(lessonMastery(progress({ bank }), "2.6", TODAY).accuracy).toBeCloseTo(1 / 3, 5);
    const due = { "b:2.6:001": { step: 0, due: TODAY } };
    expect(lessonMastery(progress({ bank, review: due }), "2.6", TODAY).accuracy).toBeCloseTo(0.5 / 3, 5);
  });

  it("reaches mastered only with strong SAT-level evidence", () => {
    const easy = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [String(i + 1).padStart(3, "0"), "ok"]));
    const sat = Object.fromEntries(Array.from({ length: 6 }, (_, i) => [String(i + 90).padStart(3, "0"), "ok"]));
    expect(lessonMastery(progress({ bank: { "2.6": easy } }), "2.6", TODAY).stage).toBe("solid");
    expect(lessonMastery(progress({ bank: { "2.6": { ...easy, ...sat } } }), "2.6", TODAY).stage).toBe("mastered");
  });
});

describe("adaptive practice", () => {
  it("moves up after three correct in a row and down after two wrong", () => {
    let state = { level: "oson" as const, run: 0 } as ReturnType<typeof adaptiveStep>;
    state = adaptiveStep(state, true);
    state = adaptiveStep(state, true);
    expect(state).toEqual({ level: "oson", run: 2 });
    state = adaptiveStep(state, true);
    expect(state).toEqual({ level: "orta", run: 0 });
    state = adaptiveStep(state, false);
    state = adaptiveStep(state, true); // breaks the wrong run
    state = adaptiveStep(state, false);
    expect(state.level).toBe("orta");
    state = adaptiveStep(state, false);
    expect(state).toEqual({ level: "oson", run: 0 });
  });

  it("stays inside the levels", () => {
    expect(adaptiveStep({ level: "sat", run: 2 }, true).level).toBe("sat");
    expect(adaptiveStep({ level: "oson", run: -1 }, false).level).toBe("oson");
  });

  it("starts at the first level that is not yet comfortable", () => {
    const bank = Object.fromEntries(Array.from({ length: 6 }, (_, i) => [String(i + 1).padStart(3, "0"), "ok"]));
    expect(startLevel(lessonMastery(progress(), "2.6", TODAY))).toBe("oson");
    expect(startLevel(lessonMastery(progress({ bank: { "2.6": bank } }), "2.6", TODAY))).toBe("orta");
  });

  it("promotes the earliest question at the wanted level, else the nearest", () => {
    const items = ["005", "050", "060", "095"].map((id) => ({ id }));
    expect(promote(items, "orta").map((row) => row.id)).toEqual(["050", "005", "060", "095"]);
    expect(promote(items, "oson")).toBe(items);
    expect(promote(items.slice(2), "oson").map((row) => row.id)).toEqual(["060", "095"]);
    // Neither is at the wanted level: the easier neighbour wins the tie.
    expect(promote([{ id: "095" }, { id: "010" }], "orta").map((row) => row.id)).toEqual(["010", "095"]);
  });
});

describe("daily plan", () => {
  const titles = { "1.1": "Modul", "1.2": "Amallar", "2.6": "Burchak koeffitsienti" };
  const order = ["1.1", "1.2", "2.6"];
  const weak = [{ code: "2.6", correct: 2, total: 8, share: 0.25 }];

  it("is empty-handed only when there is nothing to do", () => {
    const tasks = dailyPlan({ progress: progress({ done: { "1.1": true, "1.2": true, "2.6": true } }), today: TODAY, weak: [], order, titles, lastTestDay: null });
    expect(tasks).toEqual([]);
  });

  it("puts reviews first, then the weakest lesson, then the next lesson", () => {
    const review = { "s:a": { step: 0, due: TODAY }, "s:b": { step: 0, due: "2026-12-01" }, "s:c": { step: 0, due: "2026-12-20" } };
    const tasks = dailyPlan({ progress: progress({ review, done: { "1.1": true } }), today: TODAY, weak, order, titles, lastTestDay: null });
    expect(tasks.map((task) => task.kind)).toEqual(["review", "weak", "next"]);
    expect(tasks[0].count).toBe(2);
    expect(tasks[1].href).toBe("/mashq?dars=2.6&daraja=moslashuvchan");
    expect(tasks[2].href).toBe("/dars/1.2");
  });

  it("ties the practice size to the goal left after reviews and today's work", () => {
    const review = Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`s:${i}`, { step: 0, due: TODAY }]));
    const [, weakTask] = dailyPlan({ progress: progress({ review, goal: 20 }), today: TODAY, weak, order, titles, lastTestDay: null });
    expect(weakTask.count).toBe(14);
    const quiet = dailyPlan({ progress: progress({ goal: 10, days: { [TODAY]: 9 } }), today: TODAY, weak, order, titles, lastTestDay: null });
    expect(quiet.find((task) => task.kind === "weak")!.count).toBe(5);
  });

  it("shows more reviews and a test when the exam is close, and skips new lessons in the last week", () => {
    expect(reviewCap(10)).toBe(25);
    expect(reviewCap(60)).toBe(15);
    expect(reviewCap(null)).toBe(15);
    const near = dailyPlan({ progress: progress({ examDate: "2026-12-15" }), today: TODAY, weak, order, titles, lastTestDay: "2026-11-20" });
    expect(near.map((task) => task.kind)).toEqual(["weak", "test"]);
    const month = dailyPlan({ progress: progress({ examDate: "2027-01-02" }), today: TODAY, weak, order, titles, lastTestDay: "2026-12-05" });
    expect(month.map((task) => task.kind)).toEqual(["weak", "next"]);
  });
});
