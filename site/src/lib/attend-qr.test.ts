import { describe, expect, it } from "vitest";
import { parseAttendanceQr } from "./attend-qr";

describe("parseAttendanceQr", () => {
  it("reads the lesson and code from the teacher's QR link", () => {
    expect(parseAttendanceQr("https://sat-math.abenglish.workers.dev/keldim#a1b2c3d4e5f60718.123456")).toEqual({ lesson: "a1b2c3d4e5f60718", code: "123456" });
  });
  it("takes a bare six-digit code", () => {
    expect(parseAttendanceQr("654321")).toEqual({ lesson: "", code: "654321" });
  });
  it("finds nothing in other text", () => {
    expect(parseAttendanceQr("https://example.com/")).toBeNull();
  });
});
