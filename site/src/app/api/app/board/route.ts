import type { NextRequest } from "next/server";
import { classWeekSeconds, shortName, tashkentDay, weekCount, weekStart } from "@/lib/app-time";
import { currentStudent, json } from "@/lib/auth";
import { parseState } from "@/lib/class-data";

export const dynamic = "force-dynamic";

/**
 * The signed-in student's class this week (Monday to Sunday, Tashkent): questions answered and
 * minutes in the app, best first. Only for the app's «Reyting» tab.
 */
export async function GET(request: NextRequest) {
  const signedIn = await currentStudent(request);
  if (!signedIn) return json({ error: "signed-out" }, 401);
  const { database, student } = signedIn;
  const nowMs = Date.now();
  const monday = weekStart(nowMs);
  const today = tashkentDay(nowMs);
  const rows = await database
    .prepare("SELECT s.id, s.name, st.progress, st.exams, st.updated_at FROM students s LEFT JOIN student_state st ON st.student_id = s.id WHERE s.class_id = ?")
    .bind(student.class_id)
    .all<{ id: number; name: string; progress: string | null; exams: string | null; updated_at: number | null }>();
  const seconds = await classWeekSeconds(database, student.class_id, nowMs);
  const items = rows.results
    .map((row) => {
      const state = row.progress ? parseState({ progress: row.progress, exams: row.exams ?? "[]", updated_at: row.updated_at ?? 0 }) : null;
      return {
        name: shortName(row.name),
        questions: state ? weekCount(state.progress.days, monday, today) : 0,
        minutes: Math.round((seconds[row.id] ?? 0) / 60),
        me: row.id === student.id,
      };
    })
    .filter((row) => row.questions > 0 || row.minutes > 0 || row.me)
    .sort((a, b) => b.questions - a.questions || b.minutes - a.minutes);
  return json({ ok: true, className: student.class_name, week: monday, items: items.slice(0, 50), rank: items.findIndex((row) => row.me) + 1 });
}
