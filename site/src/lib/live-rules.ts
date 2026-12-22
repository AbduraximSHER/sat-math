/**
 * Rules shared by the live quiz and the QR attendance (no database here, so they are easy to test).
 *
 * Live quiz: a right answer earns 500–1000 points, more for a faster answer; a wrong one earns 0.
 * Attendance: the code on the teacher's screen is an HMAC of the lesson's secret and the current
 * 20-second window, so a photo of the QR code sent to a friend stops working within 40 seconds.
 */

export const ATT_WINDOW_S = 20;

export function livePoints(ok: boolean, ms: number, secs: number): number {
  if (!ok) return 0;
  const share = Math.max(0, 1 - Math.max(0, ms) / (secs * 1000));
  return Math.round(500 + 500 * share);
}

export function liveLeft(state: string, qAt: number | null, secs: number, nowMs: number): number {
  if (state !== "q" || !qAt) return 0;
  return Math.max(0, secs * 1000 - (nowMs - qAt));
}

export function attWindow(nowMs: number): number {
  return Math.floor(nowMs / 1000 / ATT_WINDOW_S);
}

export async function attCode(secret: string, win: number): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`att:${win}`)));
  const n = ((sig[0] << 24) >>> 0) + (sig[1] << 16) + (sig[2] << 8) + sig[3];
  return String(n % 1_000_000).padStart(6, "0");
}

/** True when the code is the current window's or the one before (the student may scan just as it changes). */
export async function attCodeOk(secret: string, code: string, nowMs: number): Promise<boolean> {
  const win = attWindow(nowMs);
  return code === (await attCode(secret, win)) || code === (await attCode(secret, win - 1));
}

/** Ten letters and digits without look-alikes, for certificates. */
export function certCode(): string {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (b) => abc[b % abc.length]).join("");
}

export function sixDigits(): string {
  return String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
}
