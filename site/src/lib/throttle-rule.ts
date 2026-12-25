/** Limits and the pure helpers behind lib/throttle.ts, kept apart so tests need no Next.js. */

export type ThrottleRow = { failed: number; locked_until: number };

/** Tries one address may make before it waits LOCK_MS. */
export const MAX_TRIES = 8;
export const LOCK_MS = 15 * 60 * 1000;

/** Admin-password tries from every address together, per clock hour. */
export const GLOBAL_MAX_TRIES = 30;
export const GLOBAL_WINDOW_MS = 60 * 60 * 1000;

/**
 * Count one try and return the row after it, in one statement, so parallel
 * requests can never all read the same old count. The try is counted before
 * the password is checked; a right password takes it back.
 *
 * - a running lock stays, and the count goes above `max`, which means "refused"
 * - a finished lock starts a fresh count at 1
 * - otherwise the count goes up by one; the try that reaches `max` starts the lock
 *
 * Bind: key, time, max, lock length in ms. SQLite evaluates every SET
 * expression against the row as it was before the update.
 */
export const CLAIM_SQL = `INSERT INTO throttle (key, failed, locked_until, updated_at)
  VALUES (?1, 1, CASE WHEN 1 >= ?3 THEN ?2 + ?4 ELSE 0 END, ?2)
  ON CONFLICT(key) DO UPDATE SET
    failed = CASE
      WHEN throttle.locked_until > ?2 THEN MAX(throttle.failed, ?3) + 1
      WHEN throttle.locked_until > 0 THEN 1
      ELSE throttle.failed + 1 END,
    locked_until = CASE
      WHEN throttle.locked_until > ?2 THEN throttle.locked_until
      WHEN throttle.locked_until > 0 THEN CASE WHEN 1 >= ?3 THEN ?2 + ?4 ELSE 0 END
      WHEN throttle.failed + 1 >= ?3 THEN ?2 + ?4
      ELSE 0 END,
    updated_at = ?2
  RETURNING failed, locked_until`;

/**
 * Take back one counted try that was allowed: the password was right, or the
 * other counter refused the request. A lock this try started ends with it; a
 * lock that already refused later tries stays. Bind: key, max.
 */
export const RELEASE_SQL = `UPDATE throttle SET
    failed = failed - 1,
    locked_until = CASE WHEN failed <= ?2 THEN 0 ELSE locked_until END
  WHERE key = ?1 AND failed > 0 AND failed <= ?2`;

export type Claim = { allowed: boolean; minutes: number };

/** Read the row CLAIM_SQL returned. `minutes` is the lock left (or just started), else 0. */
export function readClaim(row: ThrottleRow | null, time: number, max: number): Claim {
  const failed = row?.failed ?? 1;
  const lockedUntil = row?.locked_until ?? 0;
  const minutes = lockedUntil > time ? Math.max(1, Math.ceil((lockedUntil - time) / 60_000)) : 0;
  return { allowed: failed <= max, minutes };
}

/** The address a try is counted under: an IPv4 address, or the /64 network of an IPv6 one. */
export function addressKey(address: string | null | undefined): string {
  const value = (address ?? "").trim();
  if (!value) return "unknown";
  if (!value.includes(":")) return value.slice(0, 64);
  return ipv6Network(value) ?? value.slice(0, 64).toLowerCase();
}

/** The first four groups of an IPv6 address, written out, as "a:b:c:d::/64"; null when it does not parse. */
export function ipv6Network(address: string): string | null {
  let text = address.toLowerCase().replace(/^\[|\]$/g, "").replace(/%.*$/, "");
  // A dotted IPv4 tail (::ffff:1.2.3.4) is two more groups.
  const dotted = /^(.*:)(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(text);
  if (dotted) {
    const bytes = dotted.slice(2, 6).map(Number);
    if (bytes.some((byte) => byte > 255)) return null;
    text = `${dotted[1]}${((bytes[0] << 8) | bytes[1]).toString(16)}:${((bytes[2] << 8) | bytes[3]).toString(16)}`;
  }
  const halves = text.split("::");
  if (halves.length > 2) return null;
  const groupsOf = (half: string) => (half === "" ? [] : half.split(":"));
  const head = groupsOf(halves[0]);
  const tail = halves.length === 2 ? groupsOf(halves[1]) : [];
  const missing = 8 - head.length - tail.length;
  if (halves.length === 2 ? missing < 1 : missing !== 0) return null;
  const groups = [...head, ...Array<string>(halves.length === 2 ? missing : 0).fill("0"), ...tail];
  if (!groups.every((group) => /^[0-9a-f]{1,4}$/.test(group))) return null;
  return `${groups.slice(0, 4).map((group) => parseInt(group, 16).toString(16)).join(":")}::/64`;
}
