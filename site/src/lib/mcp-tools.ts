/** Read-only tools of the MCP server. Nothing here writes to the database. */
import { assignmentStatus, summarize, type Assignment } from "@/lib/classroom";
import { assignmentsFor, loadState, parseState, satSkill } from "@/lib/class-data";
import type { D1 } from "@/lib/db";
import { findLesson } from "@/lib/guide";
import { skillTotals } from "@/lib/insights";
import { levelInfo } from "@/lib/placement";
import { latestLevels, placementState } from "@/lib/placement-store";
import { classReport, reportText } from "@/lib/report";
import { dayKey } from "@/lib/study";

const TASHKENT = 5 * 3600_000;
const localTime = (time: number | null) => (time ? new Date(time + TASHKENT).toISOString().slice(0, 16).replace("T", " ") : null);
const today = () => dayKey(Date.now() + TASHKENT + new Date().getTimezoneOffset() * 60_000);
const percent = (share: number) => Math.round(share * 100);
/** "Oʻktam", "O‘ktam" and "o'ktam" are the same name. */
const plain = (value: string) => value.toLowerCase().replace(/[ʻʼ‘’`´]/g, "'").replace(/\s+/g, " ").trim();
const title = (code: string) => findLesson(code)?.lesson.titleUz ?? "";

export class ToolError extends Error {}

type Row = { id: number; name: string; class_id: number; class_name: string; last_seen: number | null; progress: string | null; exams: string | null; updated_at: number | null };

async function studentRows(database: D1): Promise<Row[]> {
  const rows = await database
    .prepare(
      "SELECT s.id, s.name, s.class_id, s.last_seen, c.name AS class_name, st.progress, st.exams, st.updated_at FROM students s JOIN classes c ON c.id = s.class_id LEFT JOIN student_state st ON st.student_id = s.id ORDER BY s.name COLLATE NOCASE",
    )
    .all<Row>();
  return rows.results;
}

const stateOf = (row: Row) => parseState({ progress: row.progress ?? "{}", exams: row.exams ?? "[]", updated_at: row.updated_at ?? 0 });

async function listStudents(database: D1, args: Record<string, unknown>) {
  const query = plain(String(args.query ?? ""));
  const klass = plain(String(args.class ?? ""));
  const [all, levels] = await Promise.all([studentRows(database), latestLevels(database)]);
  const rows = all.filter((row) => plain(row.name).includes(query) && plain(row.class_name).includes(klass));
  return {
    total: rows.length,
    students: rows.slice(0, 200).map((row) => {
      const state = stateOf(row);
      const s = summarize(state.progress, state.exams, satSkill, today());
      return { id: row.id, name: row.name, class: row.class_name, last_seen: localTime(row.last_seen), bank_solved: s.bankSolved, sat_correct: s.satCorrect, sat_answered: s.satAnswered, tests: s.tests, last_score: s.lastScore, best_score: s.bestScore, placement_level: levels.get(row.id)?.level ?? null };
    }),
  };
}

async function getStudent(database: D1, args: Record<string, unknown>) {
  const id = Number(args.student_id);
  const student = await database
    .prepare("SELECT s.id, s.name, s.class_id, s.last_seen, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id = ?")
    .bind(Number.isInteger(id) ? id : -1)
    .first<{ id: number; name: string; class_id: number; last_seen: number | null; class_name: string }>();
  if (!student) throw new ToolError("Bunday o'quvchi yo'q. id ni list_students dan oling.");
  const [state, assignments, placed] = await Promise.all([loadState(database, id), assignmentsFor(database, student.class_id), placementState(database, id)]);
  const s = summarize(state.progress, state.exams, satSkill, today());
  return {
    student: { id: student.id, name: student.name, class: student.class_name, last_seen: localTime(student.last_seen) },
    summary: {
      bank_solved: s.bankSolved, sat_correct: s.satCorrect, sat_answered: s.satAnswered, tests: s.tests, last_score: s.lastScore, best_score: s.bestScore,
      target_score: s.scoreTarget, exam_date: s.examDate, streak: s.streak, lessons_done: s.lessonsDone, last_14_days: s.activity,
    },
    weak_lessons: s.weak.map((row) => ({ code: row.code, title: title(row.code), correct: row.correct, total: row.total, pct: percent(row.share) })),
    lessons: skillTotals(state.progress, satSkill, state.exams.slice(0, 3).map((row) => row.skills)).map((row) => ({ code: row.code, title: title(row.code), correct: row.correct, total: row.total, pct: percent(row.share) })),
    tests: state.exams.map((row) => ({ form: row.form, finished_at: localTime(row.finishedAt), score: row.score.point, low: row.score.low, high: row.score.high, domains: row.domains })),
    assignments: assignments.map((row) => ({ title: row.title, due: row.due, ...assignmentStatus(row, state.progress, state.exams) })),
    placement: placed.latest
      ? {
          level: placed.latest.outcome.level,
          level_name: levelInfo(placed.latest.outcome.level).uz,
          taken_at: localTime(placed.latest.at),
          stages: placed.latest.outcome.stages,
          start_lesson: placed.latest.outcome.start ? { code: placed.latest.outcome.start, title: title(placed.latest.outcome.start) } : null,
          review_lessons: placed.latest.outcome.review.map((code) => ({ code, title: title(code) })),
          earlier: placed.history.slice(1).map((row) => ({ level: row.level, taken_at: localTime(row.at) })),
          retake_allowed: placed.retake,
        }
      : null,
  };
}

async function classReports(database: D1, args: Record<string, unknown>) {
  const wanted = plain(String(args.class ?? ""));
  const [classes, assignments, rows] = await Promise.all([
    database.prepare("SELECT id, name FROM classes ORDER BY created_at DESC").all<{ id: number; name: string }>(),
    database.prepare("SELECT * FROM assignments ORDER BY created_at DESC").all<Assignment>(),
    studentRows(database),
  ]);
  const picked = classes.results.filter((row) => plain(row.name).includes(wanted));
  if (!picked.length) throw new ToolError(`Sinf topilmadi. Sinflar: ${classes.results.map((row) => row.name).join(", ") || "yo'q"}`);
  return {
    reports: picked.map((klass) => {
      const members = rows.filter((row) => row.class_id === klass.id).map((row) => ({ row, state: stateOf(row) }));
      const data = {
        name: klass.name,
        code: "",
        students: members.map(({ row, state }) => ({ id: row.id, name: row.name, lastSeen: row.last_seen, summary: summarize(state.progress, state.exams, satSkill, today()) })),
        assignments: assignments.results
          .filter((row) => row.class_id === klass.id)
          .map((row) => ({ ...row, statuses: Object.fromEntries(members.map((m) => [m.row.id, assignmentStatus(row, m.state.progress, m.state.exams)])) })),
      };
      return { class: klass.name, text: reportText(data, classReport(data, today())) };
    }),
  };
}

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
const word = (description: string) => ({ type: "string", description, maxLength: 100 });

export const TOOLS = [
  {
    spec: { name: "list_students", title: "O'quvchilar", description: "O'quvchilar ro'yxati: id, sinf, yechilgan savollar, testlar soni, oxirgi va eng yaxshi ball, daraja testi natijasi (1–5).", inputSchema: { type: "object", properties: { query: word("Ism bo'lagi"), class: word("Sinf nomi") } }, annotations: READ_ONLY },
    run: listStudents,
  },
  {
    spec: { name: "get_student", title: "O'quvchi natijalari", description: "Bitta o'quvchi: ballar, har dars bo'yicha foiz, zaif darslar, testlar tarixi, topshiriqlar va daraja aniqlash testi natijasi.", inputSchema: { type: "object", properties: { student_id: { type: "integer", description: "id (list_students dan)" } }, required: ["student_id"] }, annotations: READ_ONLY },
    run: getStudent,
  },
  {
    spec: { name: "class_report", title: "Sinf hisoboti", description: "Haftalik hisobot matni: faollar, testlar, muddati o'tgan topshiriqlar.", inputSchema: { type: "object", properties: { class: word("Sinf nomi; berilmasa, hammasi") } }, annotations: READ_ONLY },
    run: classReports,
  },
];
