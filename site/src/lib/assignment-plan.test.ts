import { describe, expect, it } from "vitest";
import { assignmentTitle, cleanDue, planAssignments } from "@/lib/assignment-plan";
import { exams } from "@/lib/exam";
import { allLessons } from "@/lib/guide";
import { satPractice } from "@/lib/sat-practice";

const lesson = allLessons()[0]!.lesson.code;
const topic = satPractice.topics[0]!.id;
const form = String(exams.forms[0]!.form);
const form2 = String(exams.forms[1]!.form);

describe("bulk assignments", () => {
  it("gives every chosen item to every chosen class", () => {
    const plan = planAssignments({ classIds: [1, 2], known: [1, 2, 3], kind: "lesson", refs: [lesson], target: 12, due: "2027-01-05", existing: [] });
    expect("rows" in plan && plan.rows).toEqual([
      { class_id: 1, kind: "lesson", ref: lesson, target: 12, title: assignmentTitle("lesson", lesson), due: "2027-01-05" },
      { class_id: 2, kind: "lesson", ref: lesson, target: 12, title: assignmentTitle("lesson", lesson), due: "2027-01-05" },
    ]);
  });

  it("opens several test variants at once and skips ones a class already has", () => {
    const plan = planAssignments({ classIds: [1, 2], known: [1, 2], kind: "test", refs: [form, form2], existing: [{ class_id: 1, kind: "test", ref: form }] });
    if (!("rows" in plan)) throw new Error("no plan");
    expect(plan.skipped).toBe(1);
    expect(plan.rows.map((row) => `${row.class_id}:${row.ref}:${row.target}`)).toEqual([`1:${form2}:1`, `2:${form}:1`, `2:${form2}:1`]);
  });

  it("refuses unknown kinds, classes and items, and drops classes that do not exist", () => {
    expect(planAssignments({ classIds: [1], known: [1], kind: "video", refs: [lesson], existing: [] })).toEqual({ error: "kind" });
    expect(planAssignments({ classIds: [9], known: [1], kind: "lesson", refs: [lesson], existing: [] })).toEqual({ error: "class" });
    expect(planAssignments({ classIds: [1], known: [1], kind: "sat", refs: ["nope"], existing: [] })).toEqual({ error: "ref" });
    expect(planAssignments({ classIds: [1], known: [1], kind: "sat", refs: [], existing: [] })).toEqual({ error: "ref" });
    const plan = planAssignments({ classIds: [1, 9, 1, "2"], known: [1, 2], kind: "sat", refs: [topic, topic], target: 500, existing: [] });
    expect("rows" in plan && plan.rows.map((row) => [row.class_id, row.target])).toEqual([[1, 100]]);
  });

  it("keeps only real dates as due dates", () => {
    expect(cleanDue("2027-01-05")).toBe("2027-01-05");
    expect(cleanDue("2027-13-40")).toBeNull();
    expect(cleanDue("tomorrow")).toBeNull();
    expect(cleanDue("")).toBeNull();
  });
});
