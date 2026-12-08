import type { NextRequest } from "next/server";
import { NO_DB, currentStudent, json, readJson, text } from "@/lib/auth";
import { db } from "@/lib/db";
import { addReport, reportTarget, type ReportKind } from "@/lib/reports";

export const dynamic = "force-dynamic";

/** { kind: "bank" | "sat", ref, text }: flag a question that looks wrong. Signed-in students are named. */
export async function POST(request: NextRequest) {
  const body = await readJson(request);
  if (!body) return json({ error: "json required" }, 400);
  const kind = text(body.kind, 8);
  const ref = text(body.ref, 40);
  const message = text(body.text, 500);
  if ((kind !== "bank" && kind !== "sat") || !reportTarget(kind, ref)) return json({ error: "ref" }, 400);
  if (message.length < 3) return json({ error: "text" }, 400);
  const database = await db();
  if (!database) return json(NO_DB, 503);
  const signedIn = await currentStudent(request);
  const result = await addReport(database, kind as ReportKind, ref, message, signedIn?.student.id ?? null);
  return result === "ok" ? json({ ok: true }) : json({ error: "busy" }, 429);
}
