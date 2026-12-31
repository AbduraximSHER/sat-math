import type { NextRequest } from "next/server";
import { NO_DB, isAdmin, json } from "@/lib/auth";
import { appTimeFor } from "@/lib/app-time";
import { summarize } from "@/lib/classroom";
import { loadState, messagesFor, satSkill } from "@/lib/class-data";
import { db } from "@/lib/db";
import { skillTotals } from "@/lib/insights";
import { placementState } from "@/lib/placement-store";
import { dayKey } from "@/lib/study";

export const dynamic = "force-dynamic";

/** One student in detail: summary, every lesson's totals, test history. */
export async function GET(request: NextRequest) {
  const database = await db();
  if (!database) return json(NO_DB, 503);
  if (!(await isAdmin(request))) return json({ error: "signed-out" }, 401);
  const id = Number(request.nextUrl.searchParams.get("id"));
  const student = await database
    .prepare("SELECT s.id, s.name, s.created_at, s.last_seen, c.id AS class_id, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id = ?")
    .bind(Number.isFinite(id) ? id : -1)
    .first();
  if (!student) return json({ error: "not-found" }, 404);
  const state = await loadState(database, id);
  const today = request.nextUrl.searchParams.get("today") ?? dayKey(Date.now());
  return json({
    student,
    summary: summarize(state.progress, state.exams, satSkill, today),
    lessons: skillTotals(state.progress, satSkill, state.exams.slice(0, 3).map((row) => row.skills)),
    exams: state.exams.map((row) => ({ form: row.form, finishedAt: row.finishedAt, score: row.score, route: row.route, m1Correct: row.m1Correct, m2Correct: row.m2Correct, domains: row.domains })),
    updatedAt: state.updated_at,
    messages: await messagesFor(database, id, 30),
    app: await appTimeFor(database, id, Date.now()),
    /** Daraja aniqlash testi: the newest result, earlier levels, and whether a retake is allowed. */
    placement: await placementState(database, id),
  });
}
