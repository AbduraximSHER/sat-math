import { describe, expect, it } from "vitest";
import {
  exportProgress,
  importProgress,
  mergeProgress,
  mistakesOf,
  normalizeProgress,
  withBankResult,
  withSolutionSeen,
  type Progress,
} from "@/lib/progress";

const empty: Progress = { done: {}, bank: {}, tries: {} };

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

describe("stored progress", () => {
  it("reads the old format without tries", () => {
    const p = normalizeProgress({ done: { "1.1": true }, bank: { "1.1": { "001": "ok", "002": "bad" } }, last: "1.1" });
    expect(p).toEqual({ done: { "1.1": true }, bank: { "1.1": { "001": "ok" } }, tries: {}, last: "1.1" });
  });

  it("drops malformed input", () => {
    expect(normalizeProgress("nope")).toEqual(empty);
    expect(normalizeProgress({ bank: [1, 2], tries: { "1.1": { "001": -3 } } })).toEqual(empty);
  });
});

describe("transfer code", () => {
  it("round-trips", () => {
    const p: Progress = { done: { "1.9": true }, bank: { "1.9": { "001": "ok", "002": "seen" } }, tries: { "1.9": { "002": 2 } }, last: "1.9" };
    expect(importProgress(exportProgress(p))).toEqual(p);
  });

  it("rejects junk", () => {
    expect(importProgress("hello")).toBeNull();
    expect(importProgress(btoa(JSON.stringify({ v: 2 })))).toBeNull();
  });

  it("merge keeps the better result per item", () => {
    const a: Progress = { done: { "1.1": true }, bank: { "1.9": { "001": "no", "002": "ok" } }, tries: { "1.9": { "001": 1 } } };
    const b: Progress = { done: { "1.2": true }, bank: { "1.9": { "001": "ok", "002": "no", "003": "seen" } }, tries: { "1.9": { "001": 3 } } };
    const m = mergeProgress(a, b);
    expect(m.bank["1.9"]).toEqual({ "001": "ok", "002": "ok", "003": "seen" });
    expect(m.tries["1.9"]["001"]).toBe(3);
    expect(m.done).toEqual({ "1.1": true, "1.2": true });
  });
});
