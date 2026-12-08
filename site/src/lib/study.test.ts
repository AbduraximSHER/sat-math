import { describe, expect, it } from "vitest";
import { addActivity, addDays, capForExam, daysUntil, dueReviews, parseReviewKey, scheduleReview, streak } from "@/lib/study";

describe("spaced review", () => {
  it("walks 1, 3, 7, 14 and 30 days and then drops the item", () => {
    let review = scheduleReview({}, "s:a", false, "2026-12-08");
    expect(review["s:a"]).toEqual({ step: 0, due: "2026-12-09" });
    review = scheduleReview(review, "s:a", true, "2026-12-09");
    expect(review["s:a"]).toEqual({ step: 1, due: "2026-12-12" });
    review = scheduleReview(review, "s:a", true, "2026-12-12");
    expect(review["s:a"]).toEqual({ step: 2, due: "2026-12-19" });
    review = scheduleReview(review, "s:a", true, "2026-12-20");
    expect(review["s:a"]).toEqual({ step: 3, due: "2027-01-03" });
    review = scheduleReview(review, "s:a", true, "2027-01-03");
    expect(review["s:a"]).toEqual({ step: 4, due: "2027-02-02" });
    review = scheduleReview(review, "s:a", true, "2027-02-03");
    expect(review).toEqual({});
  });

  it("squeezes the gaps so the last review comes before the exam", () => {
    // Exam on the 20th: a 7-day gap from the 12th would land on the 19th (fine), 14 days would not.
    expect(capForExam("2026-12-19", "2026-12-12", "2026-12-20")).toBe("2026-12-19");
    expect(capForExam("2027-01-03", "2026-12-20", "2026-12-25")).toBe("2026-12-24");
    // Exam tomorrow or today: still at least one day out, never in the past.
    expect(capForExam("2026-12-12", "2026-12-08", "2026-12-09")).toBe("2026-12-09");
    // No exam, or the exam is over: untouched.
    expect(capForExam("2027-01-03", "2026-12-20")).toBe("2027-01-03");
    expect(capForExam("2027-01-03", "2026-12-20", "2026-12-10")).toBe("2027-01-03");
    const review = scheduleReview({ "s:a": { step: 2, due: "2026-12-10" } }, "s:a", true, "2026-12-10", "2026-12-18");
    expect(review["s:a"]).toEqual({ step: 3, due: "2026-12-17" });
  });

  it("a correct retry before the due day changes nothing", () => {
    const review = scheduleReview({}, "s:a", false, "2026-12-08");
    expect(scheduleReview(review, "s:a", true, "2026-12-08")).toBe(review);
  });

  it("a wrong answer starts over", () => {
    const review = scheduleReview({ "s:a": { step: 2, due: "2026-12-19" } }, "s:a", false, "2026-12-19");
    expect(review["s:a"]).toEqual({ step: 0, due: "2026-12-20" });
  });

  it("a correct answer on an item never missed is not scheduled", () => {
    expect(scheduleReview({}, "s:a", true, "2026-12-08")).toEqual({});
  });

  it("lists due items, oldest first", () => {
    const review = { "s:b": { step: 0, due: "2026-12-08" }, "s:a": { step: 1, due: "2026-12-05" }, "s:c": { step: 0, due: "2026-12-09" } };
    expect(dueReviews(review, "2026-12-08")).toEqual(["s:a", "s:b"]);
  });

  it("parses keys", () => {
    expect(parseReviewKey("b:1.9:004")).toEqual({ kind: "bank", code: "1.9", id: "004" });
    expect(parseReviewKey("s:slope-11")).toEqual({ kind: "sat", id: "slope-11" });
    expect(parseReviewKey("x")).toBeNull();
  });
});

describe("days", () => {
  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
    expect(daysUntil("2027-03-13", "2026-12-08")).toBe(95);
    expect(daysUntil("2026-12-07", "2026-12-08")).toBe(-1);
  });

  it("counts the streak, leaving today open", () => {
    const days = { "2026-12-05": 10, "2026-12-06": 12, "2026-12-07": 10, "2026-12-08": 3 };
    expect(streak(days, 10, "2026-12-08")).toBe(3);
    expect(streak({ ...days, "2026-12-08": 10 }, 10, "2026-12-08")).toBe(4);
    expect(streak(days, 10, "2026-12-09")).toBe(0);
    expect(streak(days, 11, "2026-12-08")).toBe(0);
  });

  it("keeps only recent days", () => {
    let days = {};
    for (let i = 0; i < 130; i += 1) days = addActivity(days, addDays("2026-01-01", i));
    expect(Object.keys(days)).toHaveLength(120);
    expect(days).not.toHaveProperty("2026-01-01");
  });
});
