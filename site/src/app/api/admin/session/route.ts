import type { NextRequest } from "next/server";
import {
  ADMIN_COOKIE,
  NO_DB,
  adminExists,
  changeAdminPassword,
  checkAdminPassword,
  clearCookie,
  endSession,
  isAdmin,
  json,
  readJson,
  setupAdmin,
  signInAdmin,
  text,
} from "@/lib/auth";
import { db } from "@/lib/db";
import { pinMatches, teacherPin } from "@/lib/teacher";
import { lockedMinutes, startAdminAttempt, throttleKey } from "@/lib/throttle";

export const dynamic = "force-dynamic";

const MIN_PASSWORD = 8;

/** Database present? Admin password set? Signed in here? */
export async function GET(request: NextRequest) {
  const database = await db();
  if (!database) return json({ database: false, setup: false, signedIn: false });
  return json({
    database: true,
    setup: await adminExists(database),
    signedIn: await isAdmin(request),
    needsTeacherPin: Boolean(teacherPin()),
  });
}

/**
 * { action: "setup", password, teacherPin? }   first visit: choose the admin password
 * { action: "login", password }
 * { action: "password", password, next }       change it; signs every admin session out
 */
export async function POST(request: NextRequest) {
  const database = await db();
  if (!database) return json(NO_DB, 503);
  const body = await readJson(request);
  if (!body) return json({ error: "json required" }, 400);
  const password = text(body.password, 200);
  if (body.action === "setup") {
    const minutes = await lockedMinutes(database, throttleKey(request, "admin"));
    if (minutes) return json({ error: "locked", minutes }, 429);
    if (await adminExists(database)) return json({ error: "already-set" }, 409);
    // When the site has a TEACHER_PIN, only someone who knows it may claim the admin account.
    if (teacherPin()) {
      const attempt = await startAdminAttempt(database, request);
      if (!attempt.allowed) return json({ error: "locked", minutes: attempt.minutes }, 429);
      if (!(await pinMatches(text(body.teacherPin, 128)))) {
        const locked = await attempt.fail();
        return locked ? json({ error: "locked", minutes: locked }, 429) : json({ error: "teacher-pin" }, 401);
      }
      await attempt.undo();
    }
    if (password.length < MIN_PASSWORD) return json({ error: "short" }, 400);
    if (!(await setupAdmin(database, password))) return json({ error: "already-set" }, 409);
    const response = json({ signedIn: true });
    await signInAdmin(database, response);
    return response;
  }

  if (body.action === "login") {
    const attempt = await startAdminAttempt(database, request);
    if (!attempt.allowed) return json({ error: "locked", minutes: attempt.minutes }, 429);
    if (!(await checkAdminPassword(database, password))) {
      const minutes = await attempt.fail();
      await new Promise((resolve) => setTimeout(resolve, 800));
      return minutes ? json({ error: "locked", minutes }, 429) : json({ error: "wrong" }, 401);
    }
    await attempt.succeed();
    const response = json({ signedIn: true });
    await signInAdmin(database, response);
    return response;
  }

  if (body.action === "password") {
    if (!(await isAdmin(request))) return json({ error: "signed-out" }, 401);
    if (!(await checkAdminPassword(database, password))) return json({ error: "wrong" }, 401);
    const next = text(body.next, 200);
    if (next.length < MIN_PASSWORD) return json({ error: "short" }, 400);
    await changeAdminPassword(database, next);
    const response = json({ signedIn: true });
    await signInAdmin(database, response);
    return response;
  }

  return json({ error: "unknown action" }, 400);
}

export async function DELETE(request: NextRequest) {
  await endSession(request, ADMIN_COOKIE);
  const response = json({ signedIn: false });
  clearCookie(response, ADMIN_COOKIE);
  return response;
}
