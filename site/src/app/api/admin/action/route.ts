import type { NextRequest } from "next/server";
import { NO_DB, classCode, cleanName, isAdmin, json, nameKey, readJson, text } from "@/lib/auth";
import { db, now, type D1 } from "@/lib/db";
import { findLesson } from "@/lib/guide";
import { isPushLink } from "@/lib/app-push";
import { assignmentTitle, cleanDue, cleanTarget, planAssignments } from "@/lib/assignment-plan";
import { setHold, setTestLock } from "@/lib/test-lock";

export const dynamic = "force-dynamic";

const id = (value: unknown) => (typeof value === "number" && Number.isInteger(value) && value > 0 ? value : -1);

async function freshCode(database: D1): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const code = classCode();
    if (!(await database.prepare("SELECT 1 FROM classes WHERE code = ?").bind(code).first())) return code;
  }
  throw new Error("no free class code");
}

/** Every admin change goes through here: { type, ...fields }. */
export async function POST(request: NextRequest) {
  const database = await db();
  if (!database) return json(NO_DB, 503);
  if (!(await isAdmin(request))) return json({ error: "signed-out" }, 401);
  const body = await readJson(request);
  if (!body) return json({ error: "json required" }, 400);

  switch (body.type) {
    case "createClass": {
      const name = cleanName(text(body.name, 80));
      if (name.length < 2) return json({ error: "name" }, 400);
      const code = await freshCode(database);
      await database.prepare("INSERT INTO classes (name, code, created_at) VALUES (?, ?, ?)").bind(name, code, now()).run();
      return json({ ok: true, code });
    }
    case "renameClass": {
      const name = cleanName(text(body.name, 80));
      if (name.length < 2) return json({ error: "name" }, 400);
      await database.prepare("UPDATE classes SET name = ? WHERE id = ?").bind(name, id(body.id)).run();
      return json({ ok: true });
    }
    case "setGate": {
      // Open lessons one after another from `start`; an empty start opens them all.
      const start = text(body.start, 10);
      if (start && !findLesson(start)) return json({ error: "lesson" }, 400);
      const classId = id(body.id);
      if (!(await database.prepare("SELECT 1 FROM classes WHERE id = ?").bind(classId).first())) return json({ error: "not-found" }, 404);
      if (start) await database.prepare("INSERT INTO class_gates (class_id, start) VALUES (?, ?) ON CONFLICT(class_id) DO UPDATE SET start = excluded.start").bind(classId, start).run();
      else await database.prepare("DELETE FROM class_gates WHERE class_id = ?").bind(classId).run();
      return json({ ok: true });
    }
    case "setTestLock": {
      // Full practice tests open only through "test" assignments while this is on (lib/test-lock.ts).
      if (typeof body.on !== "boolean") return json({ error: "on" }, 400);
      await setTestLock(database, body.on);
      return json({ ok: true, on: body.on });
    }
    case "setHold": {
      // "Close everything": no test or assignment opens to any student while this is on (lib/test-lock.ts).
      if (typeof body.on !== "boolean") return json({ error: "on" }, 400);
      await setHold(database, body.on);
      return json({ ok: true, on: body.on });
    }
    case "newCode": {
      const code = await freshCode(database);
      await database.prepare("UPDATE classes SET code = ? WHERE id = ?").bind(code, id(body.id)).run();
      return json({ ok: true, code });
    }
    case "deleteClass": {
      const classId = id(body.id);
      await database.batch([
        database.prepare("DELETE FROM sessions WHERE student_id IN (SELECT id FROM students WHERE class_id = ?)").bind(classId),
        database.prepare("DELETE FROM classes WHERE id = ?").bind(classId),
      ]);
      return json({ ok: true });
    }
    case "allowPlacementRetake": {
      // One more try at the placement test; earlier results stay.
      const student = await database.prepare("SELECT id FROM students WHERE id = ?").bind(id(body.studentId)).first<{ id: number }>();
      if (!student) return json({ error: "not-found" }, 404);
      if (body.allow === false) await database.prepare("DELETE FROM placement_retakes WHERE student_id = ?").bind(student.id).run();
      else await database.prepare("INSERT OR IGNORE INTO placement_retakes (student_id, created_at) VALUES (?, ?)").bind(student.id, now()).run();
      return json({ ok: true });
    }
    case "resetPin": {
      const studentId = id(body.studentId);
      await database.batch([
        database.prepare("UPDATE students SET pin_hash = NULL, salt = NULL, failed = 0, locked_until = 0 WHERE id = ?").bind(studentId),
        database.prepare("DELETE FROM sessions WHERE student_id = ?").bind(studentId),
      ]);
      return json({ ok: true });
    }
    case "renameStudent": {
      const name = cleanName(text(body.name, 80));
      if (name.length < 2) return json({ error: "name" }, 400);
      try {
        await database
          .prepare("UPDATE students SET name = ?, name_key = ? WHERE id = ?")
          .bind(name, nameKey(name), id(body.studentId))
          .run();
      } catch {
        return json({ error: "taken" }, 409);
      }
      return json({ ok: true });
    }
    case "deleteStudent": {
      const studentId = id(body.studentId);
      await database.batch([
        database.prepare("DELETE FROM sessions WHERE student_id = ?").bind(studentId),
        database.prepare("DELETE FROM students WHERE id = ?").bind(studentId),
      ]);
      return json({ ok: true });
    }
    case "createAssignment": {
      const kind = text(body.kind, 10);
      const ref = text(body.ref, 40);
      const title = assignmentTitle(kind, ref);
      if (!title) return json({ error: "ref" }, 400);
      await database
        .prepare("INSERT INTO assignments (class_id, kind, ref, target, title, due, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(id(body.classId), kind, ref, cleanTarget(kind, body.target), title, cleanDue(text(body.due, 10)), now())
        .run();
      return json({ ok: true });
    }
    case "createAssignments": {
      // Several classes × several lessons, topics or test variants in one go (lib/assignment-plan.ts).
      const [known, existing] = await Promise.all([
        database.prepare("SELECT id FROM classes").all<{ id: number }>(),
        database.prepare("SELECT class_id, kind, ref FROM assignments WHERE kind = 'test'").all<{ class_id: number; kind: string; ref: string }>(),
      ]);
      const plan = planAssignments({
        classIds: body.classIds,
        known: known.results.map((row) => row.id),
        kind: body.kind,
        refs: body.refs,
        target: body.target,
        due: body.due,
        existing: existing.results,
      });
      if ("error" in plan) return json({ error: plan.error }, 400);
      const at = now();
      if (plan.rows.length) {
        await database.batch(
          plan.rows.map((row) =>
            database
              .prepare("INSERT INTO assignments (class_id, kind, ref, target, title, due, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
              .bind(row.class_id, row.kind, row.ref, row.target, row.title, row.due, at),
          ),
        );
      }
      return json({ ok: true, made: plan.rows.length, skipped: plan.skipped });
    }
    case "updateAssignment": {
      // Change the due date (an empty one removes it).
      const result = await database.prepare("UPDATE assignments SET due = ? WHERE id = ?").bind(cleanDue(body.due), id(body.id)).run();
      if (!result.meta?.changes) return json({ error: "not-found" }, 404);
      return json({ ok: true });
    }
    case "deleteAssignment":
      await database.prepare("DELETE FROM assignments WHERE id = ?").bind(id(body.id)).run();
      return json({ ok: true });
    case "createAnnouncement": {
      const message = text(body.text, 500);
      if (!message) return json({ error: "text" }, 400);
      const classId = body.classId === null || body.classId === undefined ? null : id(body.classId);
      await database.prepare("INSERT INTO announcements (class_id, text, created_at) VALUES (?, ?, ?)").bind(classId, message, now()).run();
      return json({ ok: true });
    }
    case "sendMessage": {
      // One student ({ studentId }) or several at once ({ studentIds: [...] }).
      const message = text(body.text, 1000);
      if (!message) return json({ error: "text" }, 400);
      const wanted = (Array.isArray(body.studentIds) ? body.studentIds : [body.studentId]).map(id).filter((value) => value > 0).slice(0, 200);
      if (!wanted.length) return json({ error: "students" }, 400);
      const found = await database
        .prepare(`SELECT id FROM students WHERE id IN (${wanted.map(() => "?").join(", ")})`)
        .bind(...wanted)
        .all<{ id: number }>();
      if (!found.results.length) return json({ error: "not-found" }, 404);
      const at = now();
      await database.batch(found.results.map((row) => database.prepare("INSERT INTO messages (student_id, text, created_at) VALUES (?, ?, ?)").bind(row.id, message, at)));
      return json({ ok: true, sent: found.results.length });
    }
    case "deleteMessage":
      await database.prepare("DELETE FROM messages WHERE id = ?").bind(id(body.id)).run();
      return json({ ok: true });
    case "resolveReport":
      await database.prepare("UPDATE reports SET resolved_at = ? WHERE id = ? AND resolved_at IS NULL").bind(now(), id(body.id)).run();
      return json({ ok: true });
    case "deleteReport":
      await database.prepare("DELETE FROM reports WHERE id = ?").bind(id(body.id)).run();
      return json({ ok: true });
    case "sendPush": {
      // A notification for every phone with the Android app; the app checks about every 15 minutes.
      const message = text(body.body, 300);
      if (!message) return json({ error: "text" }, 400);
      const title = text(body.title, 60) || "SAT Math";
      const link = text(body.link, 200);
      await database
        .prepare("INSERT INTO app_push (title, body, link, created_at) VALUES (?, ?, ?, ?)")
        .bind(title, message, isPushLink(link) ? link : "", now())
        .run();
      return json({ ok: true });
    }
    case "deletePush":
      await database.prepare("DELETE FROM app_push WHERE id = ?").bind(id(body.id)).run();
      return json({ ok: true });
    case "deleteAnnouncement":
      await database.prepare("DELETE FROM announcements WHERE id = ?").bind(id(body.id)).run();
      return json({ ok: true });
    default:
      return json({ error: "unknown type" }, 400);
  }
}
