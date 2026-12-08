import { describe, expect, it } from "vitest";
import { checkAnswer } from "@/lib/answer-check";
import { exams } from "@/lib/exam";
import { examKeys } from "@/lib/exam-keys";

describe("exam keys", () => {
  it("has a key for every question, and every typed answer passes its own check", () => {
    for (const form of exams.forms) {
      const keys = examKeys(form.form)!;
      expect(keys).toBeDefined();
      for (const items of Object.values(form.modules))
        for (const item of items) {
          const key = keys[item.id];
          expect(key, item.id).toBeDefined();
          if (item.type === "mc") {
            expect(item.choices?.map((choice) => choice.letter)).toEqual(["A", "B", "C", "D"]);
            const right = item.choices!.find((choice) => choice.letter === key.correct);
            expect(right?.en, item.id).toBe(key.answer);
          } else {
            expect(checkAnswer(key.check!, key.answer), `${item.id}: ${key.answer}`).toEqual({ result: "correct" });
          }
        }
    }
  });
});
