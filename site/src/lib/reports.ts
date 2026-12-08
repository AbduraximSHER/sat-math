import "server-only";
import type { D1 } from "@/lib/db";
import { findLesson } from "@/lib/guide";
import { satPractice } from "@/lib/sat-practice";

/**
 * "Xato bormi?" reports: a student flags a question they think is wrong.
 * kind "bank": ref is "<lesson>:<id>" (e.g. "2.6:091"); kind "sat": ref is the SAT item id.
 */
export type ReportKind = "bank" | "sat";
export type ReportRow = { id: number; kind: ReportKind; ref: string; text: string; created_at: number; resolved_at: number | null; student: string | null; class_name: string | null };

/** At most this many reports from everyone in ten minutes, so a script cannot flood the list. */
const BURST = 30;

/** The question a report points at, for the teacher to read; null when it points at nothing. */
export function reportTarget(kind: string, ref: string): { title: string; promptUz: string; promptEn: string; href: string } | null {
  if (kind === "bank") {
    const [code, id] = ref.split(":");
    const found = code && id ? findLesson(code) : undefined;
    const item = found?.lesson.bank.find((row) => row.id === id);
    if (!found || !item) return null;
    return { title: `${code}-dars, #${id}`, promptUz: item.promptUz, promptEn: item.promptEn, href: `/dars/${code}#bank` };
  }
  if (kind === "sat") {
    const item = satPractice.items.find((row) => row.id === ref);
    if (!item) return null;
    return { title: `SAT savoli ${item.id}`, promptUz: item.promptUz, promptEn: item.promptEn, href: `/mashq/sat?mavzu=${item.topic}` };
  }
  return null;
}

export async function addReport(database: D1, kind: ReportKind, ref: string, text: string, studentId: number | null): Promise<"ok" | "busy"> {
  const since = Date.now() - 10 * 60_000;
  const recent = await database.prepare("SELECT COUNT(*) AS n FROM reports WHERE created_at > ?").bind(since).first<{ n: number }>();
  if ((recent?.n ?? 0) >= BURST) return "busy";
  await database
    .prepare("INSERT INTO reports (kind, ref, text, student_id, created_at) VALUES (?, ?, ?, ?, ?)")
    .bind(kind, ref, text, studentId, Date.now())
    .run();
  return "ok";
}

export async function listReports(database: D1): Promise<(ReportRow & { target: ReturnType<typeof reportTarget> })[]> {
  const result = await database
    .prepare(
      "SELECT r.id, r.kind, r.ref, r.text, r.created_at, r.resolved_at, s.name AS student, c.name AS class_name FROM reports r LEFT JOIN students s ON s.id = r.student_id LEFT JOIN classes c ON c.id = s.class_id ORDER BY r.resolved_at IS NOT NULL, r.created_at DESC LIMIT 200",
    )
    .all<ReportRow>();
  return result.results.map((row) => ({ ...row, target: reportTarget(row.kind, row.ref) }));
}
