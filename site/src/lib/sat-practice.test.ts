import { describe, expect, it } from "vitest";
import { satPractice, satTopics } from "@/lib/sat-practice";
import { satKeys } from "@/lib/sat-practice-keys";

describe("SAT practice set", () => {
  it("has a key for every question, and the correct letter shows the answer", () => {
    for (const item of satPractice.items) {
      const key = satKeys[item.id];
      expect(key, item.id).toBeDefined();
      expect(item.choices.map((choice) => choice.letter)).toEqual(["A", "B", "C", "D"]);
      expect(item.choices.find((choice) => choice.letter === key.correct)?.en, item.id).toBe(key.answer);
    }
    expect(Object.keys(satKeys)).toHaveLength(satPractice.items.length);
  });

  it("covers every topic at every level", () => {
    for (const topic of satTopics()) {
      expect(topic.count, topic.id).toBe(3 * satPractice.levels);
      for (const level of [1, 2, 3])
        expect(satPractice.items.filter((item) => item.topic === topic.id && item.level === level)).toHaveLength(satPractice.levels);
    }
  });

  it("the public file carries no answers", () => {
    const text = JSON.stringify(satPractice);
    expect(text).not.toContain("\"solutionEn\"");
    expect(text).not.toContain('"correct"');
    expect(text).not.toContain('"answer"');
  });
});
