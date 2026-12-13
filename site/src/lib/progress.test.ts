import { describe, expect, it } from "vitest";
import {
  cleanTarget,
  exportProgress,
  importProgress,
  mergeProgress,
  mistakesOf,
  normalizeProgress,
  withBankResult,
  withSatResult,
  withSolutionSeen,
  type Progress,
} from "@/lib/progress";

const extra = { review: {}, days: {}, goal: 10 };
const empty: Progress = { done: {}, bank: {}, tries: {}, sat: {}, ...extra };

describe("bank results", () => {
  it("counts wrong tries and marks the item wrong", () => {
    let p = withBankResult(empty, "1.9", "004", false);
    p = withBankResult(p, "1.9", "004", false);
    expect(p.bank["1.9"]["004"]).toBe("no");
    expect(p.tries["1.9"]["004"]).toBe(2);
  });

  it("a correct answer after wrong tries counts as solved", () => {
    const p = withBankResult(withBankResult(empty, "1.9", "004", false), "1.9", "004", true);
    expect(p.bank["1.9"]["004"]).toBe("ok");
  });

  it("a correct answer after opening the solution stays seen", () => {
    let p = withBankResult(empty, "1.9", "004", false);
    p = withSolutionSeen(p, "1.9", "004");
    p = withBankResult(p, "1.9", "004", true);
    expect(p.bank["1.9"]["004"]).toBe("seen");
  });

  it("opening the solution of a solved item keeps it solved", () => {
    const p = withSolutionSeen(withBankResult(empty, "1.9", "004", true), "1.9", "004");
    expect(p.bank["1.9"]["004"]).toBe("ok");
  });

  it("a wrong try on a solved item keeps it solved", () => {
    const p = withBankResult(withBankResult(empty, "1.9", "004", true), "1.9", "004", false);
    expect(p.bank["1.9"]["004"]).toBe("ok");
  });

  it("lists wrong and seen items as mistakes", () => {
    let p = withBankResult(empty, "1.9", "001", true);
    p = withBankResult(p, "1.9", "002", false);
    p = withSolutionSeen(p, "2.1", "010");
    expect(mistakesOf(p)).toEqual([
      { code: "1.9", id: "002", status: "no" },
      { code: "2.1", id: "010", status: "seen" },
    ]);
  });
});

describe("SAT practice results", () => {
  it("the latest answer decides", () => {
    let p = withSatResult(empty, "slope-21", false);
    expect(p.sat["slope-21"]).toBe("no");
    p = withSatResult(p, "slope-21", true);
    expect(p.sat["slope-21"]).toBe("ok");
    expect(withSatResult(p, "slope-21", false).sat["slope-21"]).toBe("no");
  });

  it("drops unknown statuses", () => {
    expect(normalizeProgress({ sat: { a: "ok", b: "seen", c: 1 } }).sat).toEqual({ a: "ok" });
  });
});

describe("review and activity", () => {
  const now = new Date(2026, 11, 8, 15).getTime();

  it("a wrong bank answer is due tomorrow and counts as activity", () => {
    const p = withBankResult(empty, "1.9", "004", false, now);
    expect(p.review["b:1.9:004"]).toEqual({ step: 0, due: "2026-12-09" });
    expect(p.days).toEqual({ "2026-12-08": 1 });
  });

  it("opening a solution schedules a review, but not for a solved item", () => {
    expect(withSolutionSeen(empty, "1.9", "004", now).review["b:1.9:004"]?.due).toBe("2026-12-09");
    const solved = withBankResult(empty, "1.9", "004", true, now);
    expect(withSolutionSeen(solved, "1.9", "004", now).review).toEqual({});
  });

  it("SAT answers schedule reviews too", () => {
    const p = withSatResult(empty, "slope-11", false, now);
    expect(p.review["s:slope-11"]).toEqual({ step: 0, due: "2026-12-09" });
  });
});

describe("stored progress", () => {
  it("reads the old format without tries", () => {
    const p = normalizeProgress({ done: { "1.1": true }, bank: { "1.1": { "001": "ok", "002": "bad" } }, last: "1.1" });
    expect(p).toEqual({ done: { "1.1": true }, bank: { "1.1": { "001": "ok" } }, tries: {}, sat: {}, ...extra, last: "1.1" });
  });

  it("drops malformed input", () => {
    expect(normalizeProgress("nope")).toEqual(empty);
    expect(normalizeProgress({ bank: [1, 2], tries: { "1.1": { "001": -3 } } })).toEqual(empty);
  });
});

describe("transfer code", () => {
  it("round-trips", () => {
    const p: Progress = { done: { "1.9": true }, bank: { "1.9": { "001": "ok", "002": "seen" } }, tries: { "1.9": { "002": 2 } }, sat: { "slope-21": "no" }, review: { "s:slope-21": { step: 1, due: "2026-12-10" } }, days: { "2026-12-08": 12 }, goal: 15, examDate: "2027-03-13", last: "1.9" };
    expect(importProgress(exportProgress(p))).toEqual(p);
  });

  it("rejects junk", () => {
    expect(importProgress("hello")).toBeNull();
    expect(importProgress(btoa(JSON.stringify({ v: 2 })))).toBeNull();
  });

  it("merge keeps the better result per item", () => {
    const a: Progress = { done: { "1.1": true }, bank: { "1.9": { "001": "no", "002": "ok" } }, tries: { "1.9": { "001": 1 } }, sat: { "slope-11": "ok", "slope-12": "no" }, review: { "s:x": { step: 2, due: "2026-12-20" } }, days: { "2026-12-01": 5 }, goal: 20 };
    const b: Progress = { done: { "1.2": true }, bank: { "1.9": { "001": "ok", "002": "no", "003": "seen" } }, tries: { "1.9": { "001": 3 } }, sat: { "slope-11": "no", "slope-12": "ok", "trig-31": "no" }, review: { "s:x": { step: 0, due: "2026-12-09" } }, days: { "2026-12-01": 9, "2026-12-02": 3 }, goal: 10, examDate: "2027-05-01" };
    const m = mergeProgress(a, b);
    expect(m.bank["1.9"]).toEqual({ "001": "ok", "002": "ok", "003": "seen" });
    expect(m.tries["1.9"]["001"]).toBe(3);
    expect(m.done).toEqual({ "1.1": true, "1.2": true });
    expect(m.sat).toEqual({ "slope-11": "ok", "slope-12": "ok", "trig-31": "no" });
    expect(m.review["s:x"]).toEqual({ step: 0, due: "2026-12-09" });
    expect(m.days).toEqual({ "2026-12-01": 9, "2026-12-02": 3 });
    expect(m.goal).toBe(20);
    expect(m.examDate).toBe("2027-05-01");
  });
});

describe("target score", () => {
  it("keeps SAT scores in steps of 10 and drops anything else", () => {
    expect(cleanTarget(700)).toBe(700);
    expect(cleanTarget(694)).toBe(690);
    expect(cleanTarget(150)).toBeUndefined();
    expect(cleanTarget(900)).toBeUndefined();
    expect(cleanTarget("700")).toBeUndefined();
    expect(normalizeProgress({ target: 650 }).target).toBe(650);
    expect(normalizeProgress({ target: 50 }).target).toBeUndefined();
  });

  it("prefers this browser's target when merging", () => {
    const local = normalizeProgress({ target: 720 });
    const saved = normalizeProgress({ target: 600 });
    expect(mergeProgress(local, saved).target).toBe(720);
    expect(mergeProgress(normalizeProgress({}), saved).target).toBe(600);
  });
});
