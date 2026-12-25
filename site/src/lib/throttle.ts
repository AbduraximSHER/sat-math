import "server-only";
import type { NextRequest } from "next/server";
import { now, type D1 } from "@/lib/db";
import {
  CLAIM_SQL,
  GLOBAL_MAX_TRIES,
  GLOBAL_WINDOW_MS,
  LOCK_MS,
  MAX_TRIES,
  RELEASE_SQL,
  addressKey,
  readClaim,
  type ThrottleRow,
} from "@/lib/throttle-rule";

/**
 * Slow down password guessing.
 *
 * Tries are counted in the `throttle` table per scope and per address (an IPv6
 * address by its /64 network). After MAX_TRIES failures the address waits
 * LOCK_MS. The admin password also has one counter for every address
 * together, GLOBAL_MAX_TRIES per clock hour, so many addresses cannot guess
 * without end.
 *
 * A try is counted, in one statement, before the password is checked; a right
 * password takes it back. Parallel requests therefore cannot all slip in under
 * the limit.
 */

/** The client address as Cloudflare reports it. Other headers can be set by anyone. */
export function clientAddress(request: Pick<NextRequest, "headers">): string {
  return addressKey(request.headers.get("cf-connecting-ip"));
}

export function throttleKey(request: Pick<NextRequest, "headers">, scope: string): string {
  return `${scope}:${clientAddress(request)}`;
}

/** Minutes left on a lock, or 0 when this address may try. Reads only. */
export async function lockedMinutes(database: D1, key: string): Promise<number> {
  const row = await database.prepare("SELECT failed, locked_until FROM throttle WHERE key = ?").bind(key).first<ThrottleRow>();
  const time = now();
  return row && row.locked_until > time ? Math.ceil((row.locked_until - time) / 60_000) : 0;
}

async function claim(database: D1, key: string, max: number, lockMs: number, time: number) {
  const row = await database.prepare(CLAIM_SQL).bind(key, time, max, lockMs).first<ThrottleRow>();
  return readClaim(row, time, max);
}

async function release(database: D1, key: string, max: number): Promise<void> {
  await database.prepare(RELEASE_SQL).bind(key, max).run();
}

export type Attempt =
  | { allowed: false; minutes: number }
  | {
      allowed: true;
      /** The password was wrong. Returns the minutes of the lock this try started, or 0. */
      fail: () => Promise<number>;
      /** The admin password was right: forget this address's failures. */
      succeed: () => Promise<void>;
      /**
       * Another secret was right (the TEACHER_PIN): take back this try only.
       * Earlier failures stay, so knowing the PIN gives no extra password guesses.
       */
      undo: () => Promise<void>;
    };

/**
 * Count one admin-password try from this request's address before checking it.
 * The admin sign-in, the answer-key unlock and the MCP consent page share it.
 */
export async function startAdminAttempt(database: D1, request: Pick<NextRequest, "headers">): Promise<Attempt> {
  const time = now();
  const local = throttleKey(request, "admin");
  const window = Math.floor(time / GLOBAL_WINDOW_MS);
  const global = `admin-all:${window}`;

  const mine = await claim(database, local, MAX_TRIES, LOCK_MS, time);
  if (!mine.allowed) return { allowed: false, minutes: mine.minutes };
  const all = await claim(database, global, GLOBAL_MAX_TRIES, (window + 1) * GLOBAL_WINDOW_MS - time, time);
  if (!all.allowed) {
    await release(database, local, MAX_TRIES);
    return { allowed: false, minutes: all.minutes };
  }

  return {
    allowed: true,
    async fail() {
      // Old rows are useless; drop them now and then.
      if (Math.random() < 0.05) await database.prepare("DELETE FROM throttle WHERE updated_at < ?").bind(time - 86_400_000).run();
      return Math.max(mine.minutes, all.minutes);
    },
    async succeed() {
      await database.prepare("DELETE FROM throttle WHERE key = ?").bind(local).run();
      await release(database, global, GLOBAL_MAX_TRIES);
    },
    async undo() {
      await release(database, local, MAX_TRIES);
      await release(database, global, GLOBAL_MAX_TRIES);
    },
  };
}
