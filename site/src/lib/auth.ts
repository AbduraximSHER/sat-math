import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { db, now, type D1 } from "@/lib/db";
import { NO_STORE } from "@/lib/teacher";

/**
 * Sign-in for the admin and for students.
 *
 * Passwords and PINs are stored as PBKDF2 hashes with a per-row salt. A session
 * is a random token in an HttpOnly cookie; the database keeps only its SHA-256.
 * Every state-changing request must be JSON, which a cross-site form cannot send.
 */

export const ADMIN_COOKIE = "sat_admin";
export const STUDENT_COOKIE = "sat_student";
const ADMIN_DAYS = 7;
const STUDENT_DAYS = 120;
const DAY = 86_400_000;
const MAX_FAILED = 5;
const LOCK_MS = 10 * 60 * 1000;

const hex = (bytes: ArrayBuffer | Uint8Array) =>
  Array.from(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");

export function randomHex(bytes = 32): string {
  return hex(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function sha256(text: string): Promise<string> {
  return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

export async function hashSecret(secret: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 100_000 },
    key,
    256,
  );
  return hex(bits);
}

export function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Names compare without case or extra spaces: "Ali  Valiyev" is "ali valiyev". */
export function nameKey(name: string): string {
  return name.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
}

export function cleanName(name: string): string {
  return name.normalize("NFC").trim().replace(/\s+/g, " ").slice(0, 60);
}

/** Six letters and digits without look-alikes (no 0/O, 1/I/L). */
export function classCode(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

// ---------------------------------------------------------------------------
// Request helpers

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: NO_STORE });

export const NO_DB = { error: "no-database" };

/** Parse a JSON body; null when the request is not JSON. */
export async function readJson(request: NextRequest): Promise<Record<string, unknown> | null> {
  if (!(request.headers.get("content-type") ?? "").includes("application/json")) return null;
  try {
    const body = (await request.json()) as unknown;
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

// ---------------------------------------------------------------------------
// Sessions

async function createSession(database: D1, kind: "admin" | "student", studentId: number | null, days: number): Promise<string> {
  const token = randomHex();
  await database
    .prepare("INSERT INTO sessions (token_hash, kind, student_id, expires_at) VALUES (?, ?, ?, ?)")
    .bind(await sha256(token), kind, studentId, now() + days * DAY)
    .run();
  // Drop expired sessions now and then.
  if (Math.random() < 0.05) await database.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now()).run();
  return token;
}

function setCookie(response: NextResponse, name: string, token: string, days: number) {
  response.cookies.set(name, token, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: days * 86_400 });
}

export function clearCookie(response: NextResponse, name: string) {
  response.cookies.set(name, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
}

export async function endSession(request: NextRequest, name: string): Promise<void> {
  const token = request.cookies.get(name)?.value;
  const database = await db();
  if (token && database) await database.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
}

async function sessionRow(database: D1, request: NextRequest, cookie: string, kind: "admin" | "student") {
  const token = request.cookies.get(cookie)?.value;
  if (!token || token.length !== 64) return null;
  return database
    .prepare("SELECT student_id FROM sessions WHERE token_hash = ? AND kind = ? AND expires_at > ?")
    .bind(await sha256(token), kind, now())
    .first<{ student_id: number | null }>();
}

// ---------------------------------------------------------------------------
// Admin

export async function adminExists(database: D1): Promise<boolean> {
  return Boolean(await database.prepare("SELECT 1 AS yes FROM admin WHERE id = 1").first());
}

export async function isAdmin(request: NextRequest): Promise<boolean> {
  const database = await db();
  if (!database) return false;
  return Boolean(await sessionRow(database, request, ADMIN_COOKIE, "admin"));
}

/** Set the admin password once; later calls fail because the row exists. */
export async function setupAdmin(database: D1, password: string): Promise<boolean> {
  const salt = randomHex(16);
  const result = await database
    .prepare("INSERT OR IGNORE INTO admin (id, pass_hash, salt, created_at) VALUES (1, ?, ?, ?)")
    .bind(await hashSecret(password, salt), salt, now())
    .run();
  return (result.meta?.changes ?? 0) > 0;
}

export async function changeAdminPassword(database: D1, password: string): Promise<void> {
  const salt = randomHex(16);
  await database.batch([
    database.prepare("UPDATE admin SET pass_hash = ?, salt = ? WHERE id = 1").bind(await hashSecret(password, salt), salt),
    database.prepare("DELETE FROM sessions WHERE kind = 'admin'"),
  ]);
}

export async function checkAdminPassword(database: D1, password: string): Promise<boolean> {
  const row = await database.prepare("SELECT pass_hash, salt FROM admin WHERE id = 1").first<{ pass_hash: string; salt: string }>();
  return Boolean(row) && sameText(await hashSecret(password, row!.salt), row!.pass_hash);
}

export async function signInAdmin(database: D1, response: NextResponse): Promise<void> {
  setCookie(response, ADMIN_COOKIE, await createSession(database, "admin", null, ADMIN_DAYS), ADMIN_DAYS);
}

// ---------------------------------------------------------------------------
// Students

export type StudentRow = { id: number; class_id: number; name: string; class_name: string; class_code: string };

export async function currentStudent(request: NextRequest): Promise<{ database: D1; student: StudentRow } | null> {
  const database = await db();
  if (!database) return null;
  const session = await sessionRow(database, request, STUDENT_COOKIE, "student");
  if (!session?.student_id) return null;
  const student = await database
    .prepare(
      "SELECT s.id, s.class_id, s.name, c.name AS class_name, c.code AS class_code FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id = ?",
    )
    .bind(session.student_id)
    .first<StudentRow>();
  return student ? { database, student } : null;
}

export type JoinResult =
  | { ok: true; studentId: number; created: boolean }
  | { ok: false; error: "no-class" | "wrong-pin" | "locked" | "bad-input"; minutes?: number };

/**
 * Sign in with class code, name and PIN. A new name in the class joins it with
 * that PIN; a name whose PIN the admin reset takes the PIN given now.
 */
export async function joinOrSignIn(database: D1, code: string, name: string, pin: string): Promise<JoinResult> {
  const cleaned = cleanName(name);
  if (!/^[A-Z0-9]{6}$/.test(code) || cleaned.length < 2 || !/^\d{4,8}$/.test(pin)) return { ok: false, error: "bad-input" };
  const klass = await database.prepare("SELECT id FROM classes WHERE code = ?").bind(code).first<{ id: number }>();
  if (!klass) return { ok: false, error: "no-class" };
  const key = nameKey(cleaned);
  const row = await database
    .prepare("SELECT id, pin_hash, salt, failed, locked_until FROM students WHERE class_id = ? AND name_key = ?")
    .bind(klass.id, key)
    .first<{ id: number; pin_hash: string | null; salt: string | null; failed: number; locked_until: number }>();
  const salt = randomHex(16);
  if (!row) {
    const result = await database
      .prepare("INSERT INTO students (class_id, name, name_key, pin_hash, salt, created_at, last_seen) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(klass.id, cleaned, key, await hashSecret(pin, salt), salt, now(), now())
      .run();
    return { ok: true, studentId: Number(result.meta?.last_row_id), created: true };
  }
  if (row.locked_until > now()) return { ok: false, error: "locked", minutes: Math.ceil((row.locked_until - now()) / 60_000) };
  if (!row.pin_hash || !row.salt) {
    await database
      .prepare("UPDATE students SET pin_hash = ?, salt = ?, failed = 0, locked_until = 0, last_seen = ? WHERE id = ?")
      .bind(await hashSecret(pin, salt), salt, now(), row.id)
      .run();
    return { ok: true, studentId: row.id, created: false };
  }
  // Count this try before checking the PIN, in one statement: parallel requests
  // each get their own number, and none passes once the lock has started.
  const time = now();
  const claimed = await database
    .prepare(
      `UPDATE students SET
         failed = CASE WHEN failed + 1 >= ?1 THEN 0 ELSE failed + 1 END,
         locked_until = CASE WHEN failed + 1 >= ?1 THEN ?2 ELSE 0 END
       WHERE id = ?3 AND locked_until <= ?4 AND pin_hash IS NOT NULL
       RETURNING locked_until, pin_hash, salt`,
    )
    .bind(MAX_FAILED, time + LOCK_MS, row.id, time)
    .first<{ locked_until: number; pin_hash: string; salt: string }>();
  if (!claimed) {
    const current = await database.prepare("SELECT locked_until FROM students WHERE id = ?").bind(row.id).first<{ locked_until: number }>();
    const left = (current?.locked_until ?? 0) - now();
    return left > 0 ? { ok: false, error: "locked", minutes: Math.ceil(left / 60_000) } : { ok: false, error: "wrong-pin" };
  }
  if (!sameText(await hashSecret(pin, claimed.salt), claimed.pin_hash)) {
    return claimed.locked_until > 0 ? { ok: false, error: "locked", minutes: LOCK_MS / 60_000 } : { ok: false, error: "wrong-pin" };
  }
  await database.prepare("UPDATE students SET failed = 0, locked_until = 0, last_seen = ? WHERE id = ?").bind(now(), row.id).run();
  return { ok: true, studentId: row.id, created: false };
}

export async function signInStudent(database: D1, response: NextResponse, studentId: number): Promise<void> {
  setCookie(response, STUDENT_COOKIE, await createSession(database, "student", studentId, STUDENT_DAYS), STUDENT_DAYS);
}
