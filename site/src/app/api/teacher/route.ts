import { NextRequest, NextResponse } from "next/server";
import { checkAdminPassword, readJson, signInAdmin, text } from "@/lib/auth";
import { db } from "@/lib/db";
import { canSeeKeys } from "@/lib/key-access";
import { NO_STORE, clearTeacherCookie, pinMatches, setTeacherCookie, teacherPin } from "@/lib/teacher";
import { clearFailures, lockedMinutes, recordFailure, throttleKey } from "@/lib/throttle";

export const dynamic = "force-dynamic";

/**
 * Whether this browser may open the answer key.
 * `required` stays true: the key is always the teacher's. `pin` says whether a TEACHER_PIN exists.
 */
export async function GET(request: NextRequest) {
  return NextResponse.json(
    { required: true, pin: Boolean(teacherPin()), unlocked: await canSeeKeys(request) },
    { headers: NO_STORE },
  );
}

/**
 * Open the key: { pin } holds the TEACHER_PIN or the admin password.
 * The admin password signs this browser in as admin, so the admin panel opens too.
 * Wrong tries are counted per address; too many wait 15 minutes.
 */
export async function POST(request: NextRequest) {
  const body = await readJson(request);
  if (!body) return NextResponse.json({ error: "invalid json" }, { status: 400, headers: NO_STORE });
  const secret = text(body.pin, 200);
  const database = await db();
  const key = throttleKey(request, "teacher");

  if (database) {
    const minutes = await lockedMinutes(database, key);
    if (minutes) return NextResponse.json({ unlocked: false, error: "locked", minutes }, { status: 429, headers: NO_STORE });
  }

  if (secret && (await pinMatches(secret))) {
    const response = NextResponse.json({ unlocked: true }, { headers: NO_STORE });
    await setTeacherCookie(response);
    if (database) await clearFailures(database, key);
    return response;
  }

  if (secret && database && (await checkAdminPassword(database, secret))) {
    const response = NextResponse.json({ unlocked: true, admin: true }, { headers: NO_STORE });
    await signInAdmin(database, response);
    await clearFailures(database, key);
    return response;
  }

  const minutes = database ? await recordFailure(database, key) : 0;
  await new Promise((resolve) => setTimeout(resolve, 700));
  return minutes
    ? NextResponse.json({ unlocked: false, error: "locked", minutes }, { status: 429, headers: NO_STORE })
    : NextResponse.json({ unlocked: false }, { status: 401, headers: NO_STORE });
}

/** Forget the PIN on this browser. The admin session is left alone; the admin panel signs out. */
export async function DELETE() {
  const response = NextResponse.json({ unlocked: false }, { headers: NO_STORE });
  clearTeacherCookie(response);
  return response;
}
