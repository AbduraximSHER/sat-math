import type { NextRequest } from "next/server";
import { currentStudent, json, readJson, text } from "@/lib/auth";
import { now } from "@/lib/db";
import { ask, myQuestions } from "@/lib/classroom-live";

export const dynamic = "force-dynamic";

/**
 * Questions to the teacher.
 *   GET                               → the student's questions with answers
 *   POST { body, test_name?, q? }     → ask (15 an hour at most)
 *   POST { seen: true }               → answers have been read
 */
export async function GET(request: NextRequest) {
  const signedIn = await currentStudent(request);
  if (!signedIn) return json({ error: "Sessiya tugagan, qayta kiring." }, 401);
  return json({ ok: true, items: await myQuestions(signedIn.database, signedIn.student) });
}

export async function POST(request: NextRequest) {
  const body = await readJson(request);
  if (!body) return json({ error: "json required" }, 400);
  const signedIn = await currentStudent(request);
  if (!signedIn) return json({ error: "Sessiya tugagan, qayta kiring." }, 401);
  const { database, student } = signedIn;
  if (body.seen === true) {
    await database.prepare("UPDATE questions SET seen = 1 WHERE student_id = ? AND answer IS NOT NULL").bind(student.id).run();
    return json({ ok: true });
  }
  const message = text(body.body, 1000);
  if (message.length < 3) return json({ error: "Savolingizni yozing." }, 400);
  const recent = await database.prepare("SELECT COUNT(*) AS k FROM questions WHERE student_id = ? AND created_at >= ?").bind(student.id, now() - 3_600_000).first<{ k: number }>();
  if ((recent?.k ?? 0) >= 15) return json({ error: "Bir soatda 15 tadan ko'p savol yuborib bo'lmaydi." }, 429);
  await ask(database, student, message, text(body.test_name, 120), text(body.q, 600));
  return json({ ok: true });
}
