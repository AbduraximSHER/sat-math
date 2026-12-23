import type { NextRequest } from "next/server";
import { currentStudent, json, readJson, text } from "@/lib/auth";
import { attend } from "@/lib/classroom-live";

export const dynamic = "force-dynamic";

/** «Keldim»: POST { code, lesson?, how } with the six digits from the teacher's QR code. */
export async function POST(request: NextRequest) {
  const body = await readJson(request);
  if (!body) return json({ error: "json required" }, 400);
  const signedIn = await currentStudent(request);
  if (!signedIn) return json({ error: "Sessiya tugagan, qayta kiring." }, 401);
  const code = text(body.code, 12).replace(/\D/g, "");
  if (code.length !== 6) return json({ error: "Kod 6 ta raqam bo'lishi kerak." }, 400);
  const lesson = text(body.lesson, 32).replace(/[^a-f0-9]/g, "");
  const result = await attend(signedIn.database, signedIn.student, code, lesson, text(body.how, 8));
  return json(result.body, result.status);
}
