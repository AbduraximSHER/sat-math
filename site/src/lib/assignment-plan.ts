/**
 * Giving assignments in bulk from the admin panel: several classes and several lessons,
 * topics or test variants in one go. Pure: the route checks the classes and writes the rows.
 */
import { exams } from "@/lib/exam";
import { findLesson } from "@/lib/guide";
import { satPractice } from "@/lib/sat-practice";
import type { AssignmentKind } from "@/lib/classroom";

const KINDS: AssignmentKind[] = ["lesson", "sat", "test"];
export const MAX_REFS = 30;
export const MAX_CLASSES = 50;

/** Describe what an assignment points at, or null when it points at nothing. */
export function assignmentTitle(kind: string, ref: string): string | null {
  if (kind === "lesson") {
    const found = findLesson(ref);
    return found ? `${found.lesson.code}-dars: ${found.lesson.titleUz}` : null;
  }
  if (kind === "sat") {
    const topic = satPractice.topics.find((row) => row.id === ref);
    return topic ? `SAT savollari: ${topic.uz}` : null;
  }
  if (kind === "test") return exams.forms.some((row) => String(row.form) === ref) ? `To'liq test, ${ref}-variant` : null;
  return null;
}

/** A due date the database keeps: "YYYY-MM-DD", or null for none. */
export function cleanDue(value: unknown): string | null {
  const due = typeof value === "string" ? value.trim() : "";
  return /^\d{4}-\d{2}-\d{2}$/.test(due) && !Number.isNaN(Date.parse(due)) ? due : null;
}

export function cleanTarget(kind: string, value: unknown): number {
  return kind === "test" ? 1 : Math.min(100, Math.max(1, Math.round(Number(value) || 10)));
}

export type NewAssignment = { class_id: number; kind: AssignmentKind; ref: string; target: number; title: string; due: string | null };
export type Plan = { rows: NewAssignment[]; skipped: number } | { error: "kind" | "class" | "ref" };

/**
 * The rows to add. classIds not in `known` are dropped; a test variant a class already has is
 * skipped (giving it again would only add a duplicate row that opens nothing new).
 */
export function planAssignments(input: {
  classIds: unknown;
  known: number[];
  kind: unknown;
  refs: unknown;
  target?: unknown;
  due?: unknown;
  existing: { class_id: number; kind: string; ref: string }[];
}): Plan {
  const kind = typeof input.kind === "string" ? input.kind : "";
  if (!KINDS.includes(kind as AssignmentKind)) return { error: "kind" };
  const wanted = Array.isArray(input.classIds) ? input.classIds : [];
  const classIds = [...new Set(wanted.filter((value): value is number => Number.isInteger(value) && value > 0))]
    .filter((value) => input.known.includes(value))
    .slice(0, MAX_CLASSES);
  if (!classIds.length) return { error: "class" };
  const refs = [...new Set((Array.isArray(input.refs) ? input.refs : []).filter((value): value is string => typeof value === "string" && value.length > 0 && value.length <= 40))];
  if (!refs.length || refs.length > MAX_REFS) return { error: "ref" };
  const titles = refs.map((ref) => assignmentTitle(kind, ref));
  if (titles.some((title) => title === null)) return { error: "ref" };
  const target = cleanTarget(kind, input.target);
  const due = cleanDue(input.due);
  const rows: NewAssignment[] = [];
  let skipped = 0;
  for (const classId of classIds) {
    refs.forEach((ref, index) => {
      if (kind === "test" && input.existing.some((row) => row.class_id === classId && row.kind === "test" && row.ref === ref)) {
        skipped += 1;
        return;
      }
      rows.push({ class_id: classId, kind: kind as AssignmentKind, ref, target, title: titles[index]!, due });
    });
  }
  return { rows, skipped };
}
