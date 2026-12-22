import { describe, expect, it } from "vitest";
import { allLessons } from "@/lib/guide";
import { lessonRange, parseCount, parseLevels, pickWorksheet, share } from "@/lib/worksheet";
import { worksheetDocx } from "@/lib/worksheet-docx";
import { crc32 } from "@/lib/zip";

const lessons = allLessons().map((item) => item.lesson);

describe("worksheet", () => {
  it("shares evenly and respects caps", () => {
    expect(share(10, [40, 40, 20])).toEqual([4, 3, 3]);
    expect(share(90, [40, 40, 20])).toEqual([35, 35, 20]);
    expect(share(500, [40, 20])).toEqual([40, 20]);
    expect(share(5, [])).toEqual([]);
  });

  it("reads the URL safely", () => {
    expect(parseLevels("orta,oson")).toEqual(["oson", "orta"]);
    expect(parseLevels("yomon")).toEqual(["oson", "orta", "sat"]);
    expect([parseCount("abc"), parseCount("9999"), parseCount("-3"), parseCount("80")]).toEqual([10, 200, 5, 80]);
    expect(lessonRange(lessons, "1.7", "1.10").map((l) => l.code)).toEqual(["1.7", "1.8", "1.9", "1.10"]);
    expect(lessonRange(lessons, "1.10", "1.7").map((l) => l.code)).toEqual(["1.7", "1.8", "1.9", "1.10"]);
    expect(lessonRange(lessons, "1.9", "x").map((l) => l.code)).toEqual(["1.9"]);
  });

  it("covers every chosen lesson and level, and a variant is repeatable", () => {
    const range = lessonRange(lessons, "1.7", "1.10");
    const picked = pickWorksheet(range, ["oson", "orta"], 150, 7);
    expect(picked.map((section) => section.items.length)).toEqual([38, 38, 37, 37]);
    for (const { items } of picked) {
      expect(new Set(items.map((item) => item.level))).toEqual(new Set(["oson", "orta"]));
      expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
    }
    expect(pickWorksheet(range, ["oson", "orta"], 150, 7)).toEqual(picked);
    expect(pickWorksheet(range, ["oson", "orta"], 150, 8)).not.toEqual(picked);
  });
});

describe("worksheet docx", () => {
  const section = {
    code: "9.9",
    titleUz: "Sinov",
    titleEn: "Test",
    items: [{ id: "001", level: "oson", promptEn: "Is 2^3 < 9 & true?", promptUz: "2^(−2) necha?" }],
  };
  const doc = { title: "T", subtitle: "S", sections: [section], compact: true };
  const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

  it("uses the standard checksum", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  it("escapes text and writes exponents as superscripts", () => {
    const xml = text(worksheetDocx({ ...doc, lang: "both", answers: null }));
    expect(xml).toContain("&lt; 9 &amp; true?");
    expect(xml).toMatch(/superscript"\/><\/w:rPr><w:t xml:space="preserve">3</);
    expect(xml).not.toContain("O'qituvchi uchun");
  });

  it("adds the answer page only with answers, in the worksheet language", () => {
    const answers = { "9.9": { "001": "x = 1 or x = 2" } };
    expect(text(worksheetDocx({ ...doc, lang: "uz", answers }))).toContain("x = 1 yoki x = 2");
    expect(text(worksheetDocx({ ...doc, lang: "en", answers }))).toContain("x = 1 or x = 2");
  });
});
