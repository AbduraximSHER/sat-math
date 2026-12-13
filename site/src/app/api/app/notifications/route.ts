import type { NextRequest } from "next/server";
import { json } from "@/lib/auth";
import { db, now } from "@/lib/db";
import { freshPushes, type AppPush } from "@/lib/app-push";

export const dynamic = "force-dynamic";

/**
 * The Android app asks here about every 15 minutes and shows anything newer than
 * `since` as a phone notification. Public: it holds only what the teacher sent to everyone.
 */
export async function GET(request: NextRequest) {
  const database = await db();
  if (!database) return json({ ok: true, latest: 0, items: [] });
  const since = Math.max(0, Math.floor(Number(request.nextUrl.searchParams.get("since")) || 0));
  const rows = await database
    .prepare("SELECT id, title, body, link, created_at FROM app_push ORDER BY id DESC LIMIT 20")
    .all<AppPush>();
  const latest = rows.results.reduce((max, row) => Math.max(max, row.id), 0);
  return json({ ok: true, latest, items: freshPushes(rows.results, since, now()) });
}
