import type { NextRequest } from "next/server";
import { currentStudent, json, readJson } from "@/lib/auth";
import { liveAnswer } from "@/lib/classroom-live";

export const dynamic = "force-dynamic";

/** One answer per question: POST { id, qi, choice }. */
export async function POST(request: NextRequest) {
  const body = await readJson(request);
  if (!body) return json({ error: "json required" }, 400);
  const signedIn = await currentStudent(request);
  if (!signedIn) return json({ error: "Sessiya tugagan, qayta kiring." }, 401);
  const result = await liveAnswer(signedIn.database, signedIn.student, body.id, body.qi, body.choice);
  return json(result.body, result.status);
}
