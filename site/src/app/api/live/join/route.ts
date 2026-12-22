import type { NextRequest } from "next/server";
import { currentStudent, json, readJson, text } from "@/lib/auth";
import { liveJoin } from "@/lib/classroom-live";

export const dynamic = "force-dynamic";

/** Join the live quiz on the teacher's screen: POST { code } (six digits). */
export async function POST(request: NextRequest) {
  const body = await readJson(request);
  if (!body) return json({ error: "json required" }, 400);
  const signedIn = await currentStudent(request);
  if (!signedIn) return json({ error: "Sessiya tugagan, qayta kiring." }, 401);
  const code = text(body.code, 12).replace(/\D/g, "");
  if (code.length !== 6) return json({ error: "Kod 6 ta raqamdan iborat." }, 400);
  const result = await liveJoin(signedIn.database, signedIn.student, code);
  return json(result.body, result.status);
}
