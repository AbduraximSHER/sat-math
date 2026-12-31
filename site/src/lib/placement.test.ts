// The placement test: its questions, the stage rule, and the route that saves results for the teacher.
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { checkAnswer } from "@/lib/answer-check";
import { diagnostic } from "@/lib/diagnostic";
import { exams } from "@/lib/exam";
import { itemResult } from "@/lib/exam-grade";
import { allLessons } from "@/lib/guide";
import { STAGE_COUNT, TOP_LEVEL, asExamItems, cleanOutcome, placement, placementStep, stageItems } from "@/lib/placement";
import { placementKeys } from "@/lib/placement-keys";
import { satPractice } from "@/lib/sat-practice";
import { fakeD1, type Sqlite } from "@/test/fake-d1";
import type { D1 } from "@/lib/db";

const order = allLessons().map(({ lesson }) => lesson.code);
type Result = "correct" | "incorrect" | "blank";
/** Results for whole stages: `right[i]` questions right in stage i + 1, the rest wrong. */
function results(...right: number[]): Record<string, Result> {
  const out: Record<string, Result> = {};
  right.forEach((count, index) => stageItems(index + 1).forEach((item, n) => (out[item.id] = n < count ? "correct" : "incorrect")));
  return out;
}

describe("placement questions", () => {
  it("has four stages of six, every lesson real", () => {
    expect(STAGE_COUNT).toBe(4);
    expect(TOP_LEVEL).toBe(5);
    expect(placement.levels.map((row) => row.level)).toEqual([1, 2, 3, 4, 5]);
    for (let stage = 1; stage <= STAGE_COUNT; stage += 1) expect(stageItems(stage)).toHaveLength(6);
    for (const item of placement.items) expect(order, item.id).toContain(item.skill);
    expect(new Set(placement.items.map((item) => item.id)).size).toBe(24);
  });

  it("has a key that passes its own check, and keeps answers out of the public file", () => {
    for (const item of asExamItems(placement.items)) {
      const key = placementKeys[item.id];
      expect(itemResult(item, key, item.type === "mc" ? key.correct! : key.answer).result, item.id).toBe("correct");
      if (item.type === "spr") expect(checkAnswer(key.check!, key.answer)).toEqual({ result: "correct" });
      else expect(item.choices!.find((choice) => choice.letter === key.correct)!.en, item.id).toBe(key.answer);
    }
    expect(JSON.stringify(placement)).not.toMatch(/"(answer|correct|solutionEn|check)"/);
  });

  it("shares no question with the practice tests, the diagnostic or the SAT practice set", () => {
    const used = new Set([
      ...exams.forms.flatMap((form) => Object.values(form.modules).flat()).map((item) => item.promptEn),
      ...diagnostic.forms.flat().map((item) => item.promptEn),
      ...satPractice.items.map((item) => item.promptEn),
    ]);
    for (const item of placement.items) expect(used.has(item.promptEn), item.id).toBe(false);
  });
});

describe("placement stages", () => {
  it("asks for the next stage while one is not fully answered, and counts blanks as answered", () => {
    expect(placementStep({}, order)).toEqual({ done: false, stage: 1 });
    const first = results(5);
    expect(placementStep(first, order)).toEqual({ done: false, stage: 2 });
    const blank = { ...first, [stageItems(1)[5].id]: "blank" as const };
    expect(placementStep(blank, order)).toEqual({ done: false, stage: 2 });
  });

  it("stops at the first stage that is not passed", () => {
    const step = placementStep(results(6, 3), order);
    expect(step.done).toBe(true);
    if (!step.done) return;
    expect(step.outcome.level).toBe(2);
    expect(step.outcome.stages).toEqual([
      { correct: 6, total: 6, passed: true },
      { correct: 3, total: 6, passed: false },
    ]);
    const missed = stageItems(2).slice(3).map((item) => item.skill);
    expect(step.outcome.start).toBe([...missed].sort((a, b) => order.indexOf(a) - order.indexOf(b))[0]);
    expect(step.outcome.review).toEqual([]);
  });

  it("needs four right to pass, ends at level 1 for a beginner", () => {
    const step = placementStep(results(3), order);
    expect(step.done && step.outcome.level).toBe(1);
    const pass = placementStep(results(4), order);
    expect(pass.done).toBe(false);
  });

  it("gives level 5 to a student who passes all four, with misses of passed stages to review", () => {
    const step = placementStep(results(5, 6, 4, 6), order);
    expect(step.done).toBe(true);
    if (!step.done) return;
    expect(step.outcome.level).toBe(5);
    expect(step.outcome.start).toBeNull();
    const missed = [stageItems(1)[5], ...stageItems(3).slice(4)].map((item) => item.skill);
    expect([...step.outcome.review].sort()).toEqual([...new Set(missed)].sort());
    const ranks = step.outcome.review.map((code) => order.indexOf(code));
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
  });

  it("cleans stored outcomes", () => {
    expect(cleanOutcome(null)).toBeNull();
    expect(cleanOutcome({ level: 9, stages: [] })).toBeNull();
    expect(cleanOutcome({ level: 2, stages: [{ correct: 6, total: 6, passed: true }], start: "2.2", review: ["1.1", "bad"] })).toEqual({
      level: 2,
      stages: [{ correct: 6, total: 6, passed: true }],
      start: "2.2",
      review: ["1.1"],
    });
  });
});

// The route, against an in-memory database.
let sqlite: Sqlite;
let database: D1;
let student: number | null = null;
vi.mock("@/lib/db", async (original) => ({ ...(await original<typeof import("@/lib/db")>()), db: async () => database }));
vi.mock("@/lib/auth", async (original) => ({
  ...(await original<typeof import("@/lib/auth")>()),
  currentStudent: async () =>
    student === null ? null : { database, student: { id: student, class_id: 1, name: "Ali", class_name: "A", class_code: "AAAAAA" } },
  isAdmin: async () => true,
}));
const route = await import("@/app/api/placement/route");
const action = await import("@/app/api/admin/action/route");

const post = async (url: string, handler: (request: NextRequest) => Promise<Response>, body: unknown) => {
  const response = await handler(new NextRequest(`https://x.test${url}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));
  return { status: response.status, data: (await response.json()) as Record<string, unknown> };
};
const get = async () => (await (await route.GET(new NextRequest("https://x.test/api/placement"))).json()) as Record<string, unknown>;
/** Answers with `right` correct per stage, the rest blank. */
function answers(...right: number[]): Record<string, string> {
  const out: Record<string, string> = {};
  right.forEach((count, index) =>
    stageItems(index + 1).forEach((item, n) => {
      const key = placementKeys[item.id];
      out[item.id] = n < count ? (item.type === "mc" ? key.correct! : key.answer) : "";
    }),
  );
  return out;
}

beforeEach(() => {
  ({ sqlite, database } = fakeD1());
  sqlite.exec("INSERT INTO classes (id, name, code, created_at) VALUES (1, 'A', 'AAAAAA', 1)");
  sqlite.exec("INSERT INTO students (id, class_id, name, name_key, created_at) VALUES (7, 1, 'Ali', 'ali', 1)");
  student = null;
});

describe("placement route", () => {
  it("lets a visitor take the test without saving anything", async () => {
    expect(await get()).toEqual({ signedIn: false });
    expect((await post("/api/placement", route.POST, { answers: answers(6) })).data).toEqual({ done: false, stage: 2 });
    const done = await post("/api/placement", route.POST, { answers: answers(6, 2) });
    expect(done.data).toMatchObject({ done: true, saved: false, outcome: { level: 2 } });
    expect(Object.keys(done.data.results as object)).toHaveLength(12);
    expect(sqlite.prepare("SELECT COUNT(*) AS n FROM placements").all()).toEqual([{ n: 0 }]);
  });

  it("saves a student's result once, and allows one more try only with the teacher's permission", async () => {
    student = 7;
    expect(await get()).toMatchObject({ signedIn: true, latest: null, canTake: true });
    const first = await post("/api/placement", route.POST, { answers: answers(6, 6, 1) });
    expect(first.data).toMatchObject({ done: true, saved: true, outcome: { level: 3 } });
    const after = await get();
    expect(after).toMatchObject({ canTake: false, latest: { outcome: { level: 3 } } });
    expect(Object.keys((after.latest as { results: object }).results)).toHaveLength(18);
    expect((await post("/api/placement", route.POST, { answers: answers(6) })).status).toBe(409);

    expect((await post("/api/admin/action", action.POST, { type: "allowPlacementRetake", studentId: 7 })).data).toEqual({ ok: true });
    expect(await get()).toMatchObject({ canTake: true, latest: { outcome: { level: 3 } } });
    const second = await post("/api/placement", route.POST, { answers: answers(6, 6, 6, 6) });
    expect(second.data).toMatchObject({ done: true, saved: true, outcome: { level: 5, start: null } });
    expect(await get()).toMatchObject({ canTake: false, latest: { outcome: { level: 5 } } });
    expect(sqlite.prepare("SELECT level FROM placements ORDER BY id").all()).toEqual([{ level: 3 }, { level: 5 }]);
  });

  it("lets the teacher take a permission back, and refuses an unknown student", async () => {
    student = 7;
    await post("/api/placement", route.POST, { answers: answers(2) });
    await post("/api/admin/action", action.POST, { type: "allowPlacementRetake", studentId: 7 });
    await post("/api/admin/action", action.POST, { type: "allowPlacementRetake", studentId: 7, allow: false });
    expect(await get()).toMatchObject({ canTake: false });
    expect((await post("/api/admin/action", action.POST, { type: "allowPlacementRetake", studentId: 99 })).status).toBe(404);
  });
});
