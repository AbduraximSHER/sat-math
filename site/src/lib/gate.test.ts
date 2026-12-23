import { describe, expect, it } from "vitest";
import { BANK_SIZE, currentLesson, gateFrom, isLocked, lessonWork, normalizeGate } from "@/lib/gate";
import { allLessons } from "@/lib/guide";
import { EMPTY_PROGRESS, type BankStatus, type Progress } from "@/lib/progress-data";

const order = allLessons().map(({ lesson }) => lesson.code);
const gate = gateFrom("2.5", order);
const bank = (count: number, status: BankStatus = "ok") => Object.fromEntries(Array.from({ length: count }, (_, i) => [String(i + 1).padStart(3, "0"), status]));
const work = (banks: Progress["bank"], done: string[]): Progress => ({ ...EMPTY_PROGRESS, bank: banks, done: Object.fromEntries(done.map((code) => [code, true as const])) });

describe("lessons that open one after another", () => {
  it("matches the real banks", () => {
    expect(new Set(allLessons().map(({ lesson }) => lesson.bank.length))).toEqual(new Set([BANK_SIZE]));
  });

  it("starts at the chosen lesson and leaves earlier ones open", () => {
    expect(currentLesson(gate, EMPTY_PROGRESS)).toBe("2.5");
    expect(["0.1", "2.4", "2.5"].map((code) => isLocked(gate, EMPTY_PROGRESS, code))).toEqual([false, false, false]);
    expect(["2.6", "3.1", "6.4"].map((code) => isLocked(gate, EMPTY_PROGRESS, code))).toEqual([true, true, true]);
  });

  it("needs both the reading and every question", () => {
    expect(isLocked(gate, work({ "2.5": bank(100) }, []), "2.6")).toBe(true);
    expect(isLocked(gate, work({ "2.5": bank(99) }, ["2.5"]), "2.6")).toBe(true);
    expect(isLocked(gate, work({ "2.5": { ...bank(99), "100": "no" } }, ["2.5"]), "2.6")).toBe(true);
    const finished = work({ "2.5": bank(100) }, ["2.5"]);
    expect(isLocked(gate, finished, "2.6")).toBe(false);
    expect(isLocked(gate, finished, "2.7")).toBe(true);
  });

  it("does not trap a student who had to open a solution", () => {
    expect(lessonWork(work({ "2.5": { ...bank(99), "100": "seen" } }, ["2.5"]), "2.5").complete).toBe(true);
  });

  it("does not skip ahead over an unfinished lesson", () => {
    expect(currentLesson(gate, work({ "2.6": bank(100) }, ["2.6"]))).toBe("2.5");
  });

  it("opens everything without a gate and after the last lesson", () => {
    expect(isLocked(null, EMPTY_PROGRESS, "6.4")).toBe(false);
    const all = work(Object.fromEntries(order.map((code) => [code, bank(100)])), order);
    expect(currentLesson(gate, all)).toBeNull();
    expect(isLocked(gate, all, "6.4")).toBe(false);
  });

  it("ignores an unknown start and a damaged copy", () => {
    expect(gateFrom("9.9", order)).toBeNull();
    expect([null, {}, { lessons: [] }, { lessons: [1] }].map(normalizeGate)).toEqual([null, null, null, null]);
  });
});
