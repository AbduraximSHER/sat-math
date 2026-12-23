import type { NextRequest } from "next/server";
import { currentStudent, json } from "@/lib/auth";
import { myAttendance } from "@/lib/classroom-live";

export const dynamic = "force-dynamic";

/** The student's own attendance, newest first. */
export async function GET(request: NextRequest) {
  const signedIn = await currentStudent(request);
  if (!signedIn) return json({ error: "Sessiya tugagan, qayta kiring." }, 401);
  return json({ ok: true, items: await myAttendance(signedIn.database, signedIn.student) });
}
