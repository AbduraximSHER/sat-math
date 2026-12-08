/**
 * Class reports for the admin panel: the weekly summary, a text version to
 * paste into a chat with parents, and a CSV table for Excel or Google Sheets.
 * Pure functions over the data the admin panel already has.
 */
import type { Assignment, AssignmentStatus, StudentSummary } from "@/lib/classroom";
import { addDays, dayKey } from "@/lib/study";

export type ReportStudent = { id: number; name: string; lastSeen: number | null; summary: StudentSummary };
export type ReportAssignment = Assignment & { statuses: Record<string, AssignmentStatus> };
export type ReportClass = { name: string; code: string; students: ReportStudent[]; assignments: ReportAssignment[] };

export type WeekRow = {
  id: number;
  name: string;
  /** Questions answered in the last 7 days, today included. */
  thisWeek: number;
  /** Questions answered in the 7 days before that. */
  lastWeek: number;
  /** Days with at least one answer in the last 7 days. */
  activeDays: number;
  /** Tests finished in the last 7 days, newest first. */
  tests: { form: number; point: number; finishedAt: number }[];
};

export type OverdueRow = { id: number; title: string; due: string; done: number; missing: string[] };

export type ClassReport = {
  from: string;
  to: string;
  rows: WeekRow[];
  thisWeek: number;
  lastWeek: number;
  active: number;
  inactive: string[];
  top: WeekRow[];
  overdue: OverdueRow[];
  open: { id: number; title: string; due: string | null; done: number }[];
};

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** Split a student's 14-day activity into this week and last week. */
export function weekCounts(activity: number[]): { thisWeek: number; lastWeek: number; activeDays: number } {
  const recent = activity.slice(-7);
  return { thisWeek: sum(recent), lastWeek: sum(activity.slice(-14, -7)), activeDays: recent.filter((count) => count > 0).length };
}

export function classReport(klass: ReportClass, today: string): ClassReport {
  const from = addDays(today, -6);
  const rows: WeekRow[] = klass.students.map((student) => ({
    id: student.id,
    name: student.name,
    ...weekCounts(student.summary.activity),
    tests: student.summary.recentTests.filter((test) => dayKey(test.finishedAt) >= from),
  }));
  const overdue: OverdueRow[] = [];
  const open: ClassReport["open"] = [];
  for (const assignment of klass.assignments) {
    const done = klass.students.filter((student) => assignment.statuses[student.id]?.complete).length;
    if (assignment.due && assignment.due < today && done < klass.students.length)
      overdue.push({
        id: assignment.id,
        title: assignment.title,
        due: assignment.due,
        done,
        missing: klass.students.filter((student) => !assignment.statuses[student.id]?.complete).map((student) => student.name),
      });
    else if (!assignment.due || assignment.due >= today) open.push({ id: assignment.id, title: assignment.title, due: assignment.due, done });
  }
  return {
    from,
    to: today,
    rows: [...rows].sort((a, b) => b.thisWeek - a.thisWeek || a.name.localeCompare(b.name)),
    thisWeek: sum(rows.map((row) => row.thisWeek)),
    lastWeek: sum(rows.map((row) => row.lastWeek)),
    active: rows.filter((row) => row.thisWeek > 0).length,
    inactive: rows.filter((row) => row.thisWeek === 0).map((row) => row.name),
    top: [...rows].filter((row) => row.thisWeek > 0).sort((a, b) => b.thisWeek - a.thisWeek).slice(0, 3),
    overdue,
    open,
  };
}

const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
export function longDay(day: string): string {
  const [, month, date] = day.split("-").map(Number);
  return `${date}-${MONTHS[month - 1]}`;
}

/** The weekly report as plain text, ready to paste into Telegram. */
export function reportText(klass: ReportClass, report: ClassReport): string {
  const lines = [`${klass.name}: haftalik hisobot (${longDay(report.from)} – ${longDay(report.to)})`, ""];
  lines.push(`Faol o'quvchilar: ${report.active}/${report.rows.length}`);
  lines.push(`Yechilgan savollar: ${report.thisWeek} (o'tgan hafta ${report.lastWeek})`);
  if (report.top.length) {
    lines.push("", "Eng faollar:");
    report.top.forEach((row, index) => lines.push(`${index + 1}. ${row.name} — ${row.thisWeek} ta savol, ${row.activeDays} kun`));
  }
  const tests = report.rows.flatMap((row) => row.tests.map((test) => ({ name: row.name, ...test })));
  if (tests.length) {
    lines.push("", "Shu hafta topshirilgan testlar:");
    for (const test of tests.sort((a, b) => b.point - a.point)) lines.push(`• ${test.name} — ${test.point} ball (${test.form}-variant)`);
  }
  if (report.overdue.length) {
    lines.push("", "Muddati o'tgan topshiriqlar:");
    for (const row of report.overdue) lines.push(`• ${row.title} (muddat ${longDay(row.due)}): bajarmaganlar — ${row.missing.join(", ")}`);
  }
  if (report.inactive.length) lines.push("", `Bu hafta mashq qilmaganlar: ${report.inactive.join(", ")}`);
  return lines.join("\n");
}

function cell(value: string | number | null | undefined): string {
  let text = value === null || value === undefined ? "" : String(value);
  // A name like "=SUM(...)" must stay text, not become a spreadsheet formula.
  if (/^[=+@\t]/.test(text) || (/^-/.test(text) && !/^-\d+(\.\d+)?$/.test(text))) text = `'${text}`;
  return /[";\n\r,]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function statusCell(kind: string, status: AssignmentStatus | undefined): string {
  if (!status) return "";
  if (kind === "test") return status.score === null ? "—" : String(status.score);
  return `${status.done}/${status.target}`;
}

/**
 * One row per student. Semicolons separate the columns, which Excel opens
 * correctly in Uzbek and Russian locales; the byte order mark keeps the
 * Cyrillic and Uzbek letters intact.
 */
export function classCsv(klass: ReportClass, titles: Record<string, string> = {}): string {
  const header = [
    "O'quvchi",
    "Oxirgi faollik",
    "Bu hafta savol",
    "O'tgan hafta savol",
    "Faol kunlar (7 kun)",
    "Seriya",
    "Bank yechilgan",
    "SAT to'g'ri",
    "SAT javob",
    "Testlar soni",
    "Oxirgi test",
    "Eng yaxshi test",
    "SAT sanasi",
    "Zaif darslar",
    ...klass.assignments.map((row) => (row.due ? `${row.title} (muddat ${row.due})` : row.title)),
  ];
  const lines = [header.map(cell).join(";")];
  for (const student of klass.students) {
    const s = student.summary;
    const week = weekCounts(s.activity);
    const weak = s.weak.map((row) => `${row.code}${titles[row.code] ? ` ${titles[row.code]}` : ""} (${Math.round(row.share * 100)}%)`).join(", ");
    lines.push(
      [
        student.name,
        student.lastSeen ? dayKey(student.lastSeen) : "",
        week.thisWeek,
        week.lastWeek,
        week.activeDays,
        s.streak,
        s.bankSolved,
        s.satCorrect,
        s.satAnswered,
        s.tests,
        s.lastScore,
        s.bestScore,
        s.examDate,
        weak,
        ...klass.assignments.map((row) => statusCell(row.kind, row.statuses[student.id])),
      ]
        .map(cell)
        .join(";"),
    );
  }
  return `﻿${lines.join("\r\n")}\r\n`;
}

/** A file name such as "11-A-2026-12-08.csv". */
export function csvName(className: string, today: string): string {
  const base = className.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "") || "sinf";
  return `${base}-${today}.csv`;
}
