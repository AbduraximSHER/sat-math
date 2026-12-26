import "server-only";
import type { D1 } from "@/lib/db";
import { gateFrom, type Gate } from "@/lib/gate";
import { allLessons } from "@/lib/guide";
import { mergeAttempts, normalizeAttempts, type Assignment } from "@/lib/classroom";
import type { ExamAttempt } from "@/lib/exam-history";
import { mergeProgress, normalizeProgress, type Progress } from "@/lib/progress-data";
import { satPractice } from "@/lib/sat-practice";
import { keepOpenAttempts, type TestLock } from "@/lib/test-lock";

export const satSkill: Record<string, string> = Object.fromEntries(satPractice.items.map((item) => [item.id, item.skill]));

/** Largest stored state per student; a normal year of work is far below this. */
const MAX_STATE = 400_000;

/** Test attempts without the per-question review, which stays on the device. */
export function slimAttempts(rows: ExamAttempt[]): ExamAttempt[] {
  return rows.map((row) => ({ ...row, results: {}, times: undefined }));
}

export type StoredState = { progress: Progress; exams: ExamAttempt[]; updated_at: number | null };

export async function loadState(database: D1, studentId: number): Promise<StoredState> {
  const row = await database
    .prepare("SELECT progress, exams, updated_at FROM student_state WHERE student_id = ?")
    .bind(studentId)
    .first<{ progress: string; exams: string; updated_at: number }>();
  if (!row) return { progress: normalizeProgress({}), exams: [], updated_at: null };
  return parseState(row);
}

export function parseState(row: { progress: string; exams: string; updated_at: number }): StoredState {
  const safe = (text: string) => {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return null;
    }
  };
  return { progress: normalizeProgress(safe(row.progress)), exams: normalizeAttempts(safe(row.exams)), updated_at: row.updated_at };
}

/** Merge what the browser sends into what the server has, store it, and return the result. */
export async function syncState(
  database: D1,
  studentId: number,
  progressIn: unknown,
  examsIn: unknown,
  lock?: TestLock,
): Promise<StoredState | null> {
  const stored = await loadState(database, studentId);
  const progress = mergeProgress(normalizeProgress(progressIn), stored.progress);
  // A test the teacher has not opened for this student is not taken into the account (lib/test-lock.ts).
  const incoming = slimAttempts(normalizeAttempts(examsIn));
  const exams = mergeAttempts(lock ? keepOpenAttempts(lock, incoming, stored.exams) : incoming, stored.exams);
  const progressText = JSON.stringify(progress);
  const examsText = JSON.stringify(exams);
  if (progressText.length + examsText.length > MAX_STATE) return null;
  const at = Date.now();
  await database.batch([
    database
      .prepare(
        "INSERT INTO student_state (student_id, progress, exams, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(student_id) DO UPDATE SET progress = excluded.progress, exams = excluded.exams, updated_at = excluded.updated_at",
      )
      .bind(studentId, progressText, examsText, at),
    database.prepare("UPDATE students SET last_seen = ? WHERE id = ?").bind(at, studentId),
  ]);
  return { progress, exams, updated_at: at };
}

export type Announcement = { id: number; class_id: number | null; text: string; created_at: number };

export async function announcementsFor(database: D1, classId: number | null): Promise<Announcement[]> {
  const result = await database
    .prepare("SELECT id, class_id, text, created_at FROM announcements WHERE class_id IS NULL OR class_id = ? ORDER BY created_at DESC LIMIT 10")
    .bind(classId ?? -1)
    .all<Announcement>();
  return result.results;
}

/** A private message from the teacher to one student. */
export type Message = { id: number; text: string; created_at: number; read_at: number | null };

/** A student's newest messages, unread first. */
export async function messagesFor(database: D1, studentId: number, limit = 10): Promise<Message[]> {
  const result = await database
    .prepare("SELECT id, text, created_at, read_at FROM messages WHERE student_id = ? ORDER BY read_at IS NOT NULL, created_at DESC LIMIT ?")
    .bind(studentId, limit)
    .all<Message>();
  return result.results;
}

const lessonOrder = allLessons().map(({ lesson }) => lesson.code);
export const gateOf = (start: string | null | undefined): Gate | null => gateFrom(start, lessonOrder);

export async function gateFor(database: D1, classId: number): Promise<Gate | null> {
  const row = await database.prepare("SELECT start FROM class_gates WHERE class_id = ?").bind(classId).first<{ start: string }>();
  return gateOf(row?.start);
}

export async function assignmentsFor(database: D1, classId: number): Promise<Assignment[]> {
  const result = await database
    .prepare("SELECT * FROM assignments WHERE class_id = ? ORDER BY COALESCE(due, '9999') ASC, created_at DESC")
    .bind(classId)
    .all<Assignment>();
  return result.results;
}
