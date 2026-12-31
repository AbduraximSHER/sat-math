import { describe, expect, it } from "vitest";
import { HINT_EN, SAY_EN } from "./content-en";
import { guide } from "./guide";

const UZBEK = /[oOgG]'|\b(va|bilan|uchun|emas)\b/;

describe("English for Uzbek-only content", () => {
  it("covers every glossary note", () => {
    expect(guide.glossary.filter((term) => !HINT_EN[term.en]).map((term) => term.en)).toEqual([]);
  });

  it("covers every Uzbek classroom phrase in the English teacher notes", () => {
    const phrases = guide.units.flatMap((unit) => unit.lessons.flatMap((lesson) => lesson.teacherEn));
    const missing = phrases.filter((block) => block.type === "say" && UZBEK.test(block.text) && !SAY_EN[block.text]);
    expect(missing.map((block) => block.text)).toEqual([]);
  });
});
