import type { NextRequest } from "next/server";
import { NO_DB, isAdmin, json, readJson, text } from "@/lib/auth";
import { db, now } from "@/lib/db";
import { adminQuestions, attAdminView, attList, attStart, liveAdminView, liveCreate, liveList, liveStep } from "@/lib/classroom-live";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

const id = (value: unknown) => (typeof value === "number" && Number.isInteger(value) && value > 0 ? value : null);

/**
 * Admin «Sinf» tab.
 *   GET ?live=<id> | ?att=<id> | (nothing: lists)
 *   POST { type: liveCreate | liveNext | liveReveal | liveEnd | attStart | attEnd | attMark | attRemove | answerQuestion | deleteQuestion, ... }
 */
export async function GET(request: NextRequest) {
  const database = await db();
  if (!database) return json(NO_DB, 503);
  if (!(await isAdmin(request))) return json({ error: "signed-out" }, 401);
  const params = request.nextUrl.searchParams;
  if (params.get("live")) {
    const view = await liveAdminView(database, params.get("live"));
    return view ? json(view) : json({ error: "not-found" }, 404);
  }
  if (params.get("att")) {
    const view = await attAdminView(database, params.get("att"), SITE_URL);
    return view ? json(view) : json({ error: "not-found" }, 404);
  }
  const [live, att, questions] = await Promise.all([liveList(database), attList(database), adminQuestions(database, params.get("all") === "1")]);
  return json({ ok: true, live, att, questions });
}

export async function POST(request: NextRequest) {
  const database = await db();
  if (!database) return json(NO_DB, 503);
  if (!(await isAdmin(request))) return json({ error: "signed-out" }, 401);
  const body = await readJson(request);
  if (!body) return json({ error: "json required" }, 400);
  switch (body.type) {
    case "liveCreate": {
      const made = await liveCreate(database, text(body.title, 80) || "SAT viktorina", text(body.topic, 40), Number(body.count) || 10, Number(body.secs) || 45, id(body.classId), Number(body.level) || 0);
      return made ? json({ ok: true, ...made }) : json({ error: "no-questions" }, 400);
    }
    case "liveNext":
    case "liveReveal":
    case "liveEnd": {
      const action = body.type === "liveNext" ? "next" : body.type === "liveReveal" ? "reveal" : "end";
      if (!(await liveStep(database, body.id, action))) return json({ error: "not-found" }, 404);
      return json((await liveAdminView(database, body.id)) ?? { ok: true });
    }
    case "attStart": {
      const lesson = await attStart(database, id(body.classId), text(body.title, 80));
      return json((await attAdminView(database, lesson, SITE_URL)) ?? { ok: true });
    }
    case "attEnd":
      await database.prepare("UPDATE att_lessons SET ended_at = ? WHERE id = ? AND ended_at IS NULL").bind(now(), text(body.id, 32)).run();
      return json((await attAdminView(database, text(body.id, 32), SITE_URL)) ?? { ok: true });
    case "attMark": {
      const student = await database.prepare("SELECT id, name FROM students WHERE id = ?").bind(id(body.studentId) ?? 0).first<{ id: number; name: string }>();
      if (!student) return json({ error: "not-found" }, 404);
      await database.prepare("INSERT OR IGNORE INTO att_marks (lesson, student_id, name, at, how) VALUES (?, ?, ?, ?, 'teacher')").bind(text(body.id, 32), student.id, student.name, now()).run();
      return json((await attAdminView(database, text(body.id, 32), SITE_URL)) ?? { ok: true });
    }
    case "attRemove":
      await database.prepare("DELETE FROM att_marks WHERE lesson = ? AND student_id = ?").bind(text(body.id, 32), id(body.studentId) ?? 0).run();
      return json((await attAdminView(database, text(body.id, 32), SITE_URL)) ?? { ok: true });
    case "answerQuestion": {
      const answer = text(body.answer, 2000);
      const question = await database.prepare("SELECT id, student_id, body FROM questions WHERE id = ?").bind(id(body.id) ?? 0).first<{ id: number; student_id: number; body: string }>();
      if (!question || !answer) return json({ error: "text" }, 400);
      const at = now();
      await database.batch([
        database.prepare("UPDATE questions SET answer = ?, answered_at = ?, seen = 0 WHERE id = ?").bind(answer, at, question.id),
        // Also as an ordinary message, so it shows on the site and reaches older apps too.
        database.prepare("INSERT INTO messages (student_id, text, created_at) VALUES (?, ?, ?)").bind(question.student_id, `Savolingizga javob: «${question.body.slice(0, 200)}»\n\n${answer}`, at),
      ]);
      return json({ ok: true });
    }
    case "deleteQuestion":
      await database.prepare("DELETE FROM questions WHERE id = ?").bind(id(body.id) ?? 0).run();
      return json({ ok: true });
    default:
      return json({ error: "unknown" }, 400);
  }
}
