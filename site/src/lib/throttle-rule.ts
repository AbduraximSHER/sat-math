/** The pure rule behind lib/throttle.ts, kept apart so tests need no database. */

export type ThrottleRow = { failed: number; locked_until: number };

export const MAX_TRIES = 8;
export const LOCK_MS = 15 * 60 * 1000;

/** The row after one more failed try at `time`. A finished lock starts a fresh count. */
export function nextThrottle(row: ThrottleRow | null, time: number): ThrottleRow {
  const expired = row !== null && row.locked_until > 0 && row.locked_until <= time;
  const failed = (row && !expired ? row.failed : 0) + 1;
  return failed >= MAX_TRIES ? { failed: 0, locked_until: time + LOCK_MS } : { failed, locked_until: 0 };
}
