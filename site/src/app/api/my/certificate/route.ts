import type { NextRequest } from "next/server";
import { currentStudent, json } from "@/lib/auth";
import { myCertificate } from "@/lib/classroom-live";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

/** The course certificate: issued once every lesson is marked as read; same code on every call. */
export async function GET(request: NextRequest) {
  const signedIn = await currentStudent(request);
  if (!signedIn) return json({ error: "Sessiya tugagan, qayta kiring." }, 401);
  const result = await myCertificate(signedIn.database, signedIn.student);
  return json(result.ready ? { ...result, url: `${SITE_URL}/sertifikat?c=${result.code}` } : result);
}
