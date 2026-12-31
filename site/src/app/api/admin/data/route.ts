import type { NextRequest } from "next/server";
import { NO_DB, isAdmin, json } from "@/lib/auth";
import { assignmentStatus, summarize, type Assignment } from "@/lib/classroom";
import { gateOf, parseState, satSkill, type Announcement } from "@/lib/class-data";
import type { AppPush } from "@/lib/app-push";
import { db } from "@/lib/db";
import { currentLesson, lessonWork } from "@/lib/gate";
import { listReports } from "@/lib/reports";
import { skillTotals } from "@/lib/insights";
import { latestLevels } from "@/lib/placement-store";
import { dayKey } from "@/lib/study";
import { holdOn, testLockOn } from "@/lib/test-lock";

export const dynamic = "force-dynamic";

type ClassRow = { id: number; name: string; code: string; created_at: number; gate: string | null };
type StudentRow = { id: number; class_id: number; name: string; created_at: number; last_seen: number | null; has_pin: number; progress: string | null; exams: string | null; updated_at: number | null };

/** Everything the admin panel shows, in one request. */
export async function GET(request: NextRequest) {
  const database = await db();
  if (!database) return json(NO_DB, 503);
  if (!(await isAdmin(request))) return json({ error: "signed-out" }, 401);
  const today = request.nextUrl.searchParams.get("today") ?? dayKey(Date.now());

  const [classes, students, assignments, announcements, reports, pushes, levels] = await Promise.all([
    database.prepare("SELECT c.id, c.name, c.code, c.created_at, g.start AS gate FROM classes c LEFT JOIN class_gates g ON g.class_id = c.id ORDER BY c.created_at DESC").all<ClassRow>(),
    database
      .prepare(
        "SELECT s.id, s.class_id, s.name, s.created_at, s.last_seen, s.pin_hash IS NOT NULL AS has_pin, st.progress, st.exams, st.updated_at FROM students s LEFT JOIN student_state st ON st.student_id = s.id ORDER BY s.name COLLATE NOCASE",
      )
      .all<StudentRow>(),
    database.prepare("SELECT * FROM assignments ORDER BY created_at DESC").all<Assignment>(),
    database.prepare("SELECT id, class_id, text, created_at FROM announcements ORDER BY created_at DESC").all<Announcement>(),
    listReports(database),
    database.prepare("SELECT id, title, body, link, created_at FROM app_push ORDER BY id DESC LIMIT 20").all<AppPush>(),
    latestLevels(database),
  ]);

  const states = new Map(
    students.results.map((row) => [row.id, parseState({ progress: row.progress ?? "{}", exams: row.exams ?? "[]", updated_at: row.updated_at ?? 0 })]),
  );

  // Site-wide statistics: lessons missed most across all students.
  const lessonTotals: Record<string, { correct: number; total: number }> = {};
  let tests = 0;
  let scoreSum = 0;
  let activeWeek = 0;
  const weekAgo = Date.now() - 7 * 86_400_000;
  for (const row of students.results) {
    const state = states.get(row.id)!;
    for (const skill of skillTotals(state.progress, satSkill, state.exams.slice(0, 3).map((attempt) => attempt.skills))) {
      const total = (lessonTotals[skill.code] ??= { correct: 0, total: 0 });
      total.correct += skill.correct;
      total.total += skill.total;
    }
    tests += state.exams.length;
    scoreSum += state.exams.reduce((sum, attempt) => sum + attempt.score.point, 0);
    if ((row.last_seen ?? 0) > weekAgo) activeWeek += 1;
  }
  const hardest = Object.entries(lessonTotals)
    .filter(([, row]) => row.total >= 5)
    .map(([code, row]) => ({ code, ...row, share: row.correct / row.total }))
    .sort((a, b) => a.share - b.share)
    .slice(0, 8);

  return json({
    testLock: await testLockOn(database),
    hold: await holdOn(database),
    stats: {
      classes: classes.results.length,
      students: students.results.length,
      activeWeek,
      tests,
      averageScore: tests ? Math.round(scoreSum / tests / 10) * 10 : null,
      hardest,
    },
    classes: classes.results.map((klass) => {
      const members = students.results.filter((row) => row.class_id === klass.id);
      const gate = gateOf(klass.gate);
      const classAssignments = assignments.results.filter((row) => row.class_id === klass.id);
      return {
        ...klass,
        students: members.map((row) => {
          const state = states.get(row.id)!;
          const lesson = currentLesson(gate, state.progress);
          return {
            id: row.id,
            name: row.name,
            lastSeen: row.last_seen,
            hasPin: Boolean(row.has_pin),
            /** Where the student is when lessons open one after another. */
            step: lesson ? { code: lesson, ...lessonWork(state.progress, lesson) } : null,
            summary: summarize(state.progress, state.exams, satSkill, today),
            /** Newest placement test level, 1 to 5, or null before the test. */
            placement: levels.get(row.id) ?? null,
          };
        }),
        assignments: classAssignments.map((assignment) => ({
          ...assignment,
          statuses: Object.fromEntries(
            members.map((row) => {
              const state = states.get(row.id)!;
              return [row.id, assignmentStatus(assignment, state.progress, state.exams)];
            }),
          ),
        })),
      };
    }),
    announcements: announcements.results,
    pushes: pushes.results,
    reports,
  });
}
