import type { NextRequest } from "next/server";
import { NO_DB, json } from "@/lib/auth";
import { db } from "@/lib/db";
import { findCert } from "@/lib/classroom-live";

export const dynamic = "force-dynamic";

/** Public check of a certificate by its ten-character code. */
export async function GET(request: NextRequest) {
  const database = await db();
  if (!database) return json(NO_DB, 503);
  const code = (request.nextUrl.searchParams.get("c") ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length !== 10) return json({ error: "Kod 10 belgidan iborat." }, 400);
  const cert = await findCert(database, code);
  if (!cert) return json({ ok: false, error: "Bunday sertifikat topilmadi." }, 404);
  return json({ ok: true, code: cert.code, name: cert.name, lessons: cert.lessons, date: new Date(cert.created_at).toISOString().slice(0, 10) });
}
