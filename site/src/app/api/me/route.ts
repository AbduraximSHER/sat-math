import type { NextRequest } from "next/server";
import { STUDENT_COOKIE, clearCookie, currentStudent, endSession, isAdmin, joinOrSignIn, json, readJson, signInStudent, text, NO_DB } from "@/lib/auth";
import { assignmentStatus } from "@/lib/classroom";
import { announcementsFor, assignmentsFor, gateFor, loadState, messagesFor, syncState, type StoredState } from "@/lib/class-data";
import { db, type D1 } from "@/lib/db";
import type { StudentRow } from "@/lib/auth";
import { testLockFor } from "@/lib/test-lock";

export const dynamic = "force-dynamic";

async function view(database: D1, student: StudentRow, state: StoredState, teacher = false) {
  const testLock = await testLockFor(database, teacher, student.class_id);
  // While the teacher keeps everything closed, the student sees no assignments (lib/test-lock.ts).
  const assignments = (testLock.hold ? [] : await assignmentsFor(database, student.class_id)).map((row) => ({
    ...row,
    status: assignmentStatus(row, state.progress, state.exams),
  }));
  return {
    database: true,
    student: { name: student.name, className: student.class_name, classCode: student.class_code, gate: await gateFor(database, student.class_id) },
    state,
    assignments,
    announcements: await announcementsFor(database, student.class_id),
    messages: await messagesFor(database, student.id, 5),
    /** Which full practice tests this student may take (lib/test-lock.ts). */
    testLock,
    teacher,
  };
}

/** Who is signed in on this browser, their synced state, assignments and announcements. */
export async function GET(request: NextRequest) {
  const signedIn = await currentStudent(request);
  const teacher = await isAdmin(request);
  if (signedIn) return json(await view(signedIn.database, signedIn.student, await loadState(signedIn.database, signedIn.student.id), teacher));
  const database = await db();
  if (!database) return json({ database: false, student: null, announcements: [], teacher: false });
  return json({ database: true, student: null, teacher, announcements: await announcementsFor(database, null), testLock: await testLockFor(database, teacher, null) });
}

/**
 * { action: "login", code, name, pin }   sign in, or join the class with a new name
 * { action: "sync", progress, exams }    merge this browser's work into the account
 * { action: "read", id }                 mark one of the teacher's messages as read
 */
export async function POST(request: NextRequest) {
  const body = await readJson(request);
  if (!body) return json({ error: "json required" }, 400);

  if (body.action === "login") {
    const database = await db();
    if (!database) return json(NO_DB, 503);
    const result = await joinOrSignIn(database, text(body.code, 12).toUpperCase(), text(body.name, 80), text(body.pin, 12));
    if (!result.ok) {
      if (result.error === "wrong-pin") await new Promise((resolve) => setTimeout(resolve, 600));
      return json(result, result.error === "bad-input" ? 400 : 401);
    }
    const student = await database
      .prepare("SELECT s.id, s.class_id, s.name, c.name AS class_name, c.code AS class_code FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id = ?")
      .bind(result.studentId)
      .first<StudentRow>();
    const response = json({ ...(await view(database, student!, await loadState(database, result.studentId))), created: result.created });
    await signInStudent(database, response, result.studentId);
    return response;
  }

  if (body.action === "sync") {
    const signedIn = await currentStudent(request);
    if (!signedIn) return json({ error: "signed-out" }, 401);
    const teacher = await isAdmin(request);
    const lock = await testLockFor(signedIn.database, teacher, signedIn.student.class_id);
    const state = await syncState(signedIn.database, signedIn.student.id, body.progress, body.exams, lock);
    if (!state) return json({ error: "too-large" }, 413);
    return json(await view(signedIn.database, signedIn.student, state, teacher));
  }

  if (body.action === "read") {
    const signedIn = await currentStudent(request);
    if (!signedIn) return json({ error: "signed-out" }, 401);
    const messageId = typeof body.id === "number" && Number.isInteger(body.id) ? body.id : -1;
    await signedIn.database
      .prepare("UPDATE messages SET read_at = ? WHERE id = ? AND student_id = ? AND read_at IS NULL")
      .bind(Date.now(), messageId, signedIn.student.id)
      .run();
    return json({ ok: true, messages: await messagesFor(signedIn.database, signedIn.student.id, 5) });
  }

  return json({ error: "unknown action" }, 400);
}

/** Sign out on this browser. The account and its work stay. */
export async function DELETE(request: NextRequest) {
  await endSession(request, STUDENT_COOKIE);
  const response = json({ student: null });
  clearCookie(response, STUDENT_COOKIE);
  return response;
}
