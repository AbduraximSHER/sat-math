import type { NextRequest } from "next/server";
import { currentStudent, json } from "@/lib/auth";
import { liveState } from "@/lib/classroom-live";

export const dynamic = "force-dynamic";

/** What the student's phone shows now: GET ?id=. The right answer is sent only after the teacher opens it. */
export async function GET(request: NextRequest) {
  const signedIn = await currentStudent(request);
  if (!signedIn) return json({ error: "Sessiya tugagan, qayta kiring." }, 401);
  const result = await liveState(signedIn.database, signedIn.student, request.nextUrl.searchParams.get("id"));
  return json(result.body, result.status);
}
