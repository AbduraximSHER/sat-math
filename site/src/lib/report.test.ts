import { describe, expect, it } from "vitest";
import type { StudentSummary } from "@/lib/classroom";
import { classCsv, classReport, csvName, reportText, weekCounts, type ReportClass } from "@/lib/report";

const summary = (activity: number[], extra: Partial<StudentSummary> = {}): StudentSummary => ({
  bankSolved: 5,
  satCorrect: 3,
  satAnswered: 4,
  tests: 0,
  lastScore: null,
  bestScore: null,
  today: activity.at(-1) ?? 0,
  goal: 10,
  streak: 1,
  reviewsDue: 0,
  examDate: null,
  scoreTarget: null,
  lessonsDone: 0,
  activity,
  weak: [],
  recentTests: [],
  ...extra,
});

const zeros = (n: number) => Array.from({ length: n }, () => 0);
const today = "2026-12-08";
const noon = (day: string) => new Date(`${day}T12:00:00`).getTime();

const klass: ReportClass = {
  name: "11-A",
  code: "ABC123",
  students: [
    { id: 1, name: "Ali", lastSeen: noon("2026-12-08"), summary: summary([...zeros(7), 5, 0, 0, 3, 0, 0, 2], { tests: 1, recentTests: [{ form: 2, point: 640, finishedAt: noon("2026-12-06") }] }) },
    { id: 2, name: "Vali", lastSeen: null, summary: summary([4, 4, ...zeros(12)], { recentTests: [{ form: 1, point: 500, finishedAt: noon("2026-11-20") }] }) },
    { id: 3, name: "=Hack;\"x\"", lastSeen: null, summary: summary([...zeros(13), 20]) },
  ],
  assignments: [
    {
      id: 7, class_id: 1, kind: "lesson", ref: "2.6", target: 10, title: "2.6-dars: Qiyalik", due: "2026-12-05", created_at: 0,
      statuses: { 1: { done: 10, target: 10, complete: true, score: null }, 2: { done: 3, target: 10, complete: false, score: null }, 3: { done: 0, target: 10, complete: false, score: null } },
    },
    {
      id: 8, class_id: 1, kind: "test", ref: "1", target: 1, title: "To'liq test, 1-variant", due: null, created_at: 0,
      statuses: { 1: { done: 1, target: 1, complete: true, score: 610 }, 2: { done: 0, target: 1, complete: false, score: null } },
    },
  ],
};

describe("report", () => {
  it("splits 14 days into two weeks", () => {
    expect(weekCounts([1, 1, ...zeros(5), 2, 0, 3, ...zeros(4)])).toEqual({ thisWeek: 5, lastWeek: 2, activeDays: 2 });
  });

  it("builds the weekly class report", () => {
    const report = classReport(klass, today);
    expect(report.from).toBe("2026-12-02");
    expect(report.thisWeek).toBe(30);
    expect(report.lastWeek).toBe(8);
    expect(report.active).toBe(2);
    expect(report.inactive).toEqual(["Vali"]);
    expect(report.top.map((row) => row.name)).toEqual(["=Hack;\"x\"", "Ali"]);
    expect(report.rows.find((row) => row.id === 1)!.tests).toHaveLength(1);
    expect(report.rows.find((row) => row.id === 2)!.tests).toHaveLength(0);
    expect(report.overdue).toEqual([{ id: 7, title: "2.6-dars: Qiyalik", due: "2026-12-05", done: 1, missing: ["Vali", "=Hack;\"x\""] }]);
    expect(report.open.map((row) => row.id)).toEqual([8]);
    const text = reportText(klass, report);
    expect(text).toContain("11-A: haftalik hisobot (2-dekabr – 8-dekabr)");
    expect(text).toContain("Ali — 640 ball (2-variant)");
    expect(text).toContain("Bu hafta mashq qilmaganlar: Vali");
  });

  it("writes a CSV that spreadsheets open safely", () => {
    const csv = classCsv(klass, { "2.6": "Qiyalik" });
    expect(csv.startsWith("﻿O'quvchi;")).toBe(true);
    const lines = csv.trim().split("\r\n");
    expect(lines).toHaveLength(4);
    expect(lines[0]).toContain("2.6-dars: Qiyalik (muddat 2026-12-05)");
    expect(lines[1]).toBe("Ali;2026-12-08;10;0;3;1;5;3;4;1;;;;;10/10;610");
    expect(lines[2].endsWith(";3/10;—")).toBe(true);
    expect(lines[3].startsWith(`"'=Hack;""x""";`)).toBe(true);
    expect(csvName("11-A guruh", today)).toBe("11-A-guruh-2026-12-08.csv");
  });
});
