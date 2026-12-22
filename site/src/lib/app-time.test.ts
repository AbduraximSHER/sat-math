import { describe, expect, it } from "vitest";
import { cleanDays, shortName, tashkentDay, weekCount, weekStart } from "@/lib/app-time";

describe("app time", () => {
  const noon = Date.UTC(2026, 11, 23, 7, 0); // Wednesday 12:00 in Tashkent

  it("uses Tashkent days and weeks from Monday", () => {
    expect(tashkentDay(Date.UTC(2026, 11, 22, 19, 30))).toBe("2026-12-23");
    expect(tashkentDay(Date.UTC(2026, 11, 22, 18, 59))).toBe("2026-12-22");
    expect(weekStart(noon)).toBe("2026-12-21");
    expect(weekStart(Date.UTC(2026, 11, 20, 19, 30))).toBe("2026-12-21");
    expect(weekStart(Date.UTC(2026, 11, 20, 18, 30))).toBe("2026-12-14");
  });

  it("keeps only recent, sane rows from the phone", () => {
    const rows = cleanDays(
      [
        { day: "2026-12-23", sec: 600.7 },
        { day: "2026-12-01", sec: 50 },
        { day: "2026-12-25", sec: 50 },
        { day: "2026-12-22", sec: -5 },
        { day: "bad", sec: 5 },
        { day: "2026-12-20", sec: 999_999 },
      ],
      noon,
    );
    expect(rows).toEqual([
      { day: "2026-12-23", sec: 600 },
      { day: "2026-12-20", sec: 18 * 3600 },
    ]);
    expect(cleanDays("nope", noon)).toEqual([]);
  });

  it("shows classmates by first name and initial", () => {
    expect(shortName("Ali  Valiyev")).toBe("Ali V.");
    expect(shortName("Madina")).toBe("Madina");
    expect(shortName("")).toBe("");
  });

  it("counts this week's questions only", () => {
    expect(weekCount({ "2026-12-20": 9, "2026-12-21": 3, "2026-12-23": 4, "2026-12-24": 7 }, "2026-12-21", "2026-12-23")).toBe(7);
  });
});
