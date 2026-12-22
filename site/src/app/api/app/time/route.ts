import type { NextRequest } from "next/server";
import { appTimeFor, cleanDays, saveAppTime } from "@/lib/app-time";
import { currentStudent, json, readJson } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Time in the Android app (only while the app itself is open).
 *   GET                              → this student's last 30 days
 *   POST { days: [{day, sec}], goal } → keep the larger count per day, return the same as GET
 */
export async function GET(request: NextRequest) {
  const signedIn = await currentStudent(request);
  if (!signedIn) return json({ error: "signed-out" }, 401);
  return json({ ok: true, ...(await appTimeFor(signedIn.database, signedIn.student.id, Date.now())) });
}

export async function POST(request: NextRequest) {
  const body = await readJson(request);
  if (!body) return json({ error: "json required" }, 400);
  const signedIn = await currentStudent(request);
  if (!signedIn) return json({ error: "signed-out" }, 401);
  const nowMs = Date.now();
  await saveAppTime(signedIn.database, signedIn.student.id, cleanDays(body.days, nowMs), Number(body.goal), nowMs);
  return json({ ok: true, ...(await appTimeFor(signedIn.database, signedIn.student.id, nowMs)) });
}
