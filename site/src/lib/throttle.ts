import "server-only";
import type { NextRequest } from "next/server";
import { now, type D1 } from "@/lib/db";
import { nextThrottle, type ThrottleRow } from "@/lib/throttle-rule";

/**
 * Slow down password and PIN guessing.
 *
 * Failed tries are counted per scope ("admin", "teacher") and per address in
 * the `throttle` table. After MAX_TRIES failures the address waits LOCK_MS. A
 * lock on one address never locks the teacher out from another device.
 */

export function throttleKey(request: NextRequest, scope: string): string {
  const address =
    request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return `${scope}:${address.slice(0, 64)}`;
}

/** Minutes left on a lock, or 0 when this address may try. */
export async function lockedMinutes(database: D1, key: string): Promise<number> {
  const row = await database.prepare("SELECT failed, locked_until FROM throttle WHERE key = ?").bind(key).first<ThrottleRow>();
  const time = now();
  return row && row.locked_until > time ? Math.ceil((row.locked_until - time) / 60_000) : 0;
}

/** Count one failed try. Returns the minutes of the lock it started, or 0. */
export async function recordFailure(database: D1, key: string): Promise<number> {
  const time = now();
  const row = await database.prepare("SELECT failed, locked_until FROM throttle WHERE key = ?").bind(key).first<ThrottleRow>();
  const next = nextThrottle(row, time);
  await database
    .prepare(
      "INSERT INTO throttle (key, failed, locked_until, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET failed = excluded.failed, locked_until = excluded.locked_until, updated_at = excluded.updated_at",
    )
    .bind(key, next.failed, next.locked_until, time)
    .run();
  // Old rows are useless; drop them now and then.
  if (Math.random() < 0.05) await database.prepare("DELETE FROM throttle WHERE updated_at < ?").bind(time - 86_400_000).run();
  return next.locked_until > time ? Math.ceil((next.locked_until - time) / 60_000) : 0;
}

export async function clearFailures(database: D1, key: string): Promise<void> {
  await database.prepare("DELETE FROM throttle WHERE key = ?").bind(key).run();
}
