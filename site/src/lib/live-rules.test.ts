import { describe, expect, it } from "vitest";
import { attCode, attCodeOk, certCode, liveLeft, livePoints, sixDigits } from "@/lib/live-rules";

describe("live quiz points", () => {
  it("gives 0 for a wrong answer and 500–1000 for a right one", () => {
    expect(livePoints(false, 100, 20)).toBe(0);
    expect(livePoints(true, 0, 20)).toBe(1000);
    expect(livePoints(true, 10_000, 20)).toBe(750);
    expect(livePoints(true, 25_000, 20)).toBe(500);
  });
  it("counts time left only while a question is open", () => {
    expect(liveLeft("q", 1_000, 20, 6_000)).toBe(15_000);
    expect(liveLeft("q", 1_000, 20, 60_000)).toBe(0);
    expect(liveLeft("reveal", 1_000, 20, 6_000)).toBe(0);
  });
});

describe("attendance code", () => {
  it("is six digits and changes with the window", async () => {
    const a = await attCode("secret", 100);
    expect(a).toMatch(/^\d{6}$/);
    expect(await attCode("secret", 100)).toBe(a);
    expect(await attCode("other", 100)).not.toBe(a);
  });
  it("accepts the current and the previous window only", async () => {
    const nowMs = 2_000_000_000_000;
    const win = Math.floor(nowMs / 20_000);
    expect(await attCodeOk("s", await attCode("s", win), nowMs)).toBe(true);
    expect(await attCodeOk("s", await attCode("s", win - 1), nowMs)).toBe(true);
    expect(await attCodeOk("s", await attCode("s", win - 3), nowMs)).toBe(false);
  });
});

describe("codes", () => {
  it("makes certificate and quiz codes of the right shape", () => {
    expect(certCode()).toMatch(/^[A-HJ-NP-Z2-9]{10}$/);
    expect(sixDigits()).toMatch(/^[1-9]\d{5}$/);
  });
});
