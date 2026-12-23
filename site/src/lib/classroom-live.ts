import "server-only";
import type { D1 } from "@/lib/db";
import { now } from "@/lib/db";
import type { StudentRow } from "@/lib/auth";
import { allLessons } from "@/lib/guide";
import { satPractice } from "@/lib/sat-practice";
import { satKeys } from "@/lib/sat-practice-keys";
import { attCode, attCodeOk, attWindow, ATT_WINDOW_S, certCode, liveLeft, livePoints, sixDigits } from "@/lib/live-rules";
import { randomHex } from "@/lib/auth";

/**
 * Darsda (Android ilova 2.1 va admin panel): jonli viktorina, QR davomat, o'qituvchiga savol, sertifikat.
 * The JSON shapes match Test Vault's, so the same app screens work on both sites.
 */

export type LiveQ = { p: string; c: string; o: string[]; a: number; h: string };
type LiveRow = { id: string; code: string; title: string; class_id: number | null; qs: string; secs: number; state: string; qi: number; q_at: number | null; created_at: number; ended_at: number | null };

const SIX_HOURS = 6 * 3_600_000;

/** SAT questions of one topic (or of all topics when topic is ""), with their answers, for a quiz. */
export function liveQuestions(topic: string, count: number, level: number): LiveQ[] {
  const pool = satPractice.items.filter((item) => (!topic || item.topic === topic) && (!level || item.level === level) && satKeys[item.id]);
  const shuffled = pool.slice();
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, count).map((item) => {
    const key = satKeys[item.id];
    return {
      p: item.promptUz || item.promptEn,
      c: item.promptUz && item.promptEn !== item.promptUz ? item.promptEn : "",
      o: item.choices.map((choice) => choice.uz || choice.en),
      a: Math.max(0, item.choices.findIndex((choice) => choice.letter === key.correct)),
      h: key.solutionUz || key.solutionEn,
    };
  });
}

async function liveById(database: D1, id: unknown): Promise<LiveRow | null> {
  if (typeof id !== "string" || !/^[a-f0-9]{16}$/.test(id)) return null;
  return database.prepare("SELECT * FROM live_sessions WHERE id = ?").bind(id).first<LiveRow>();
}

async function liveBoard(database: D1, sid: string) {
  return (
    await database
      .prepare(
        "SELECT p.student_id, p.name, COALESCE(SUM(a.pts), 0) AS score, COALESCE(SUM(a.ok), 0) AS okn FROM live_players p " +
          "LEFT JOIN live_answers a ON a.sid = p.sid AND a.student_id = p.student_id WHERE p.sid = ? GROUP BY p.student_id ORDER BY score DESC, p.joined_at",
      )
      .bind(sid)
      .all<{ student_id: number; name: string; score: number; okn: number }>()
  ).results;
}

async function liveCounts(database: D1, sid: string, qi: number, n: number): Promise<number[]> {
  const rows = (await database.prepare("SELECT choice, COUNT(*) AS k FROM live_answers WHERE sid = ? AND qi = ? GROUP BY choice").bind(sid, qi).all<{ choice: number; k: number }>()).results;
  const out = new Array(n).fill(0) as number[];
  for (const row of rows) if (row.choice >= 0 && row.choice < n) out[row.choice] = row.k;
  return out;
}

export async function liveJoin(database: D1, student: StudentRow, code: string) {
  const row = await database
    .prepare("SELECT * FROM live_sessions WHERE code = ? AND state != 'end' AND created_at >= ? ORDER BY created_at DESC LIMIT 1")
    .bind(code, now() - SIX_HOURS)
    .first<LiveRow>();
  if (!row) return { status: 404, body: { error: "Bunday viktorina topilmadi yoki tugagan." } };
  if (row.class_id && row.class_id !== student.class_id) return { status: 403, body: { error: "Bu viktorina boshqa sinf uchun." } };
  await database.prepare("INSERT OR IGNORE INTO live_players (sid, student_id, name, joined_at) VALUES (?, ?, ?, ?)").bind(row.id, student.id, student.name, now()).run();
  return { status: 200, body: { ok: true, id: row.id, title: row.title, n: (JSON.parse(row.qs) as LiveQ[]).length } };
}

export async function liveState(database: D1, student: StudentRow, id: unknown) {
  const row = await liveById(database, id);
  if (!row) return { status: 404, body: { error: "Viktorina topilmadi." } };
  const qs = JSON.parse(row.qs) as LiveQ[];
  const out: Record<string, unknown> = { ok: true, id: row.id, title: row.title, state: row.state, qi: row.qi, n: qs.length, secs: row.secs };
  const players = await database.prepare("SELECT COUNT(*) AS k FROM live_players WHERE sid = ?").bind(row.id).first<{ k: number }>();
  out.players = players?.k ?? 0;
  const q = qs[row.qi];
  if ((row.state === "q" || row.state === "reveal") && q) {
    out.q = { p: q.p, c: q.c, o: q.o };
    out.left_ms = liveLeft(row.state, row.q_at, row.secs, now());
    const mine = await database
      .prepare("SELECT choice, ok, pts FROM live_answers WHERE sid = ? AND student_id = ? AND qi = ?")
      .bind(row.id, student.id, row.qi)
      .first<{ choice: number; ok: number; pts: number }>();
    out.mine = mine ? { choice: mine.choice } : null;
    if (row.state === "reveal") {
      out.reveal = { a: q.a, h: q.h, counts: await liveCounts(database, row.id, row.qi, q.o.length) };
      if (mine) out.mine = { choice: mine.choice, ok: mine.ok === 1, pts: mine.pts };
    }
  }
  if (row.state !== "q") {
    const board = await liveBoard(database, row.id);
    const i = board.findIndex((r) => r.student_id === student.id);
    out.me = i >= 0 ? { rank: i + 1, score: board[i].score, right: board[i].okn } : null;
    out.top = board.slice(0, 5).map((r, k) => ({ rank: k + 1, name: r.name, score: r.score }));
  }
  return { status: 200, body: out };
}

export async function liveAnswer(database: D1, student: StudentRow, id: unknown, qi: unknown, choice: unknown) {
  const row = await liveById(database, id);
  if (!row) return { status: 404, body: { error: "Viktorina topilmadi." } };
  const q = (JSON.parse(row.qs) as LiveQ[])[row.qi];
  if (row.state !== "q" || !q || Number(qi) !== row.qi) return { status: 409, body: { ok: false, late: true, error: "Bu savol yopilgan." } };
  const ms = now() - (row.q_at ?? now());
  if (ms > row.secs * 1000 + 2000) return { status: 409, body: { ok: false, late: true, error: "Vaqt tugadi." } };
  const pick = Number(choice);
  if (!Number.isInteger(pick) || pick < 0 || pick >= q.o.length) return { status: 400, body: { error: "Javob noto'g'ri." } };
  const ok = pick === q.a;
  await database.prepare("INSERT OR IGNORE INTO live_players (sid, student_id, name, joined_at) VALUES (?, ?, ?, ?)").bind(row.id, student.id, student.name, now()).run();
  const result = await database
    .prepare("INSERT OR IGNORE INTO live_answers (sid, student_id, qi, choice, ok, ms, pts) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(row.id, student.id, row.qi, pick, ok ? 1 : 0, Math.max(0, ms), livePoints(ok, ms, row.secs))
    .run();
  return { status: 200, body: { ok: true, saved: Boolean(result.meta?.changes) } };
}

export async function liveCreate(database: D1, title: string, topic: string, count: number, secs: number, classId: number | null, level: number) {
  const qs = liveQuestions(topic, Math.max(1, Math.min(40, count)), level);
  if (!qs.length) return null;
  let code = "";
  for (let i = 0; i < 10 && !code; i += 1) {
    const c = sixDigits();
    if (!(await database.prepare("SELECT 1 FROM live_sessions WHERE code = ? AND state != 'end' AND created_at >= ?").bind(c, now() - SIX_HOURS).first())) code = c;
  }
  const id = randomHex(8);
  await database
    .prepare("INSERT INTO live_sessions (id, code, title, class_id, qs, secs, state, qi, q_at, created_at) VALUES (?, ?, ?, ?, ?, ?, 'lobby', -1, NULL, ?)")
    .bind(id, code, title, classId, JSON.stringify(qs), Math.max(10, Math.min(180, secs)), now())
    .run();
  return { id, code, n: qs.length };
}

export async function liveStep(database: D1, id: unknown, action: string) {
  const row = await liveById(database, id);
  if (!row) return false;
  // A stopped quiz stays stopped, even when another window still shows its buttons.
  if (row.state === "end") return true;
  const n = (JSON.parse(row.qs) as LiveQ[]).length;
  if (action === "next") {
    if (row.qi + 1 >= n) await database.prepare("UPDATE live_sessions SET state = 'end', ended_at = ? WHERE id = ?").bind(now(), row.id).run();
    else await database.prepare("UPDATE live_sessions SET state = 'q', qi = ?, q_at = ? WHERE id = ?").bind(row.qi + 1, now(), row.id).run();
  } else if (action === "reveal") {
    if (row.state === "q") await database.prepare("UPDATE live_sessions SET state = 'reveal' WHERE id = ?").bind(row.id).run();
  } else if (action === "end") {
    await database.prepare("UPDATE live_sessions SET state = 'end', ended_at = ? WHERE id = ?").bind(now(), row.id).run();
  } else return false;
  return true;
}

export async function liveAdminView(database: D1, id: unknown) {
  const row = await liveById(database, id);
  if (!row) return null;
  const qs = JSON.parse(row.qs) as LiveQ[];
  const board = await liveBoard(database, row.id);
  const out: Record<string, unknown> = {
    ok: true, id: row.id, code: row.code, title: row.title, state: row.state, qi: row.qi, n: qs.length, secs: row.secs,
    players: board.length, top: board.slice(0, 10).map((r, k) => ({ rank: k + 1, name: r.name, score: r.score, right: r.okn })),
  };
  const q = qs[row.qi];
  if (q && (row.state === "q" || row.state === "reveal")) {
    const counts = await liveCounts(database, row.id, row.qi, q.o.length);
    Object.assign(out, { q, left_ms: liveLeft(row.state, row.q_at, row.secs, now()), counts, answered: counts.reduce((x, y) => x + y, 0) });
  }
  return out;
}

export async function liveList(database: D1) {
  return (
    await database
      .prepare("SELECT s.id, s.code, s.title, s.state, s.created_at, (SELECT COUNT(*) FROM live_players p WHERE p.sid = s.id) AS players FROM live_sessions s ORDER BY s.created_at DESC LIMIT 12")
      .all()
  ).results;
}

// ---------------------------------------------------------------------------
// Davomat

type AttRow = { id: string; class_id: number | null; title: string; secret: string; created_at: number; ended_at: number | null };

export async function attend(database: D1, student: StudentRow, code: string, lesson: string, how: string) {
  const rows = (await database.prepare("SELECT * FROM att_lessons WHERE ended_at IS NULL AND created_at >= ? ORDER BY created_at DESC LIMIT 20").bind(now() - 5 * 3_600_000).all<AttRow>()).results;
  let hit: AttRow | null = null;
  for (const row of rows) {
    if (lesson && row.id !== lesson) continue;
    if (await attCodeOk(row.secret, code, now())) {
      hit = row;
      break;
    }
  }
  if (!hit) return { status: 400, body: { error: "Kod eskirgan yoki noto'g'ri. Ekrandagi yangi kodni skanerlang." } };
  if (hit.class_id && hit.class_id !== student.class_id) return { status: 403, body: { error: "Bu dars boshqa sinf uchun." } };
  const result = await database
    .prepare("INSERT OR IGNORE INTO att_marks (lesson, student_id, name, at, how) VALUES (?, ?, ?, ?, ?)")
    .bind(hit.id, student.id, student.name, now(), how === "code" ? "code" : "qr")
    .run();
  return { status: 200, body: { ok: true, title: hit.title, already: !result.meta?.changes } };
}

export async function myAttendance(database: D1, student: StudentRow) {
  const rows = (
    await database
      .prepare("SELECT m.at, l.title FROM att_marks m JOIN att_lessons l ON l.id = m.lesson WHERE m.student_id = ? ORDER BY m.at DESC LIMIT 60")
      .bind(student.id)
      .all<{ at: number; title: string }>()
  ).results;
  return rows.map((row) => ({ title: row.title, at: new Date(row.at).toISOString().slice(0, 19) }));
}

export async function attStart(database: D1, classId: number | null, title: string) {
  const id = randomHex(8);
  await database.prepare("INSERT INTO att_lessons (id, class_id, title, secret, created_at) VALUES (?, ?, ?, ?, ?)").bind(id, classId, title || "Dars", randomHex(16), now()).run();
  return id;
}

export async function attAdminView(database: D1, id: unknown, siteUrl: string) {
  if (typeof id !== "string") return null;
  const row = await database.prepare("SELECT * FROM att_lessons WHERE id = ?").bind(id).first<AttRow>();
  if (!row) return null;
  const marks = (await database.prepare("SELECT student_id, name, at, how FROM att_marks WHERE lesson = ? ORDER BY at").bind(row.id).all()).results;
  const missing = row.class_id
    ? (await database.prepare("SELECT id AS student_id, name FROM students WHERE class_id = ? AND id NOT IN (SELECT student_id FROM att_marks WHERE lesson = ?) ORDER BY name").bind(row.class_id, row.id).all()).results
    : [];
  const out: Record<string, unknown> = { ok: true, id: row.id, title: row.title, class_id: row.class_id, created_at: row.created_at, ended_at: row.ended_at, marks, missing };
  if (!row.ended_at) {
    const nowMs = now();
    const win = attWindow(nowMs);
    out.code = await attCode(row.secret, win);
    out.left_ms = (win + 1) * ATT_WINDOW_S * 1000 - nowMs;
    out.qr = `${siteUrl}/keldim#${row.id}.${out.code as string}`;
  }
  return out;
}

export async function attList(database: D1) {
  return (
    await database
      .prepare("SELECT l.id, l.title, l.class_id, l.created_at, l.ended_at, (SELECT COUNT(*) FROM att_marks m WHERE m.lesson = l.id) AS n FROM att_lessons l ORDER BY l.created_at DESC LIMIT 20")
      .all()
  ).results;
}

// ---------------------------------------------------------------------------
// O'qituvchiga savol

export async function myQuestions(database: D1, student: StudentRow) {
  const rows = (
    await database
      .prepare("SELECT id, ref, qtext, body, created_at, answer, answered_at, seen FROM questions WHERE student_id = ? ORDER BY id DESC LIMIT 50")
      .bind(student.id)
      .all<{ id: number; ref: string | null; qtext: string | null; body: string; created_at: number; answer: string | null; answered_at: number | null; seen: number }>()
  ).results;
  return rows.map((row) => ({
    id: row.id, test_name: row.ref ?? "", qtext: row.qtext ?? "", body: row.body, answer: row.answer,
    created_at: new Date(row.created_at).toISOString().slice(0, 19), seen: row.seen,
  }));
}

export async function ask(database: D1, student: StudentRow, body: string, ref: string, qtext: string) {
  await database.prepare("INSERT INTO questions (student_id, ref, qtext, body, created_at) VALUES (?, ?, ?, ?, ?)").bind(student.id, ref, qtext, body, now()).run();
}

export async function adminQuestions(database: D1, all: boolean) {
  return (
    await database
      .prepare(
        "SELECT q.id, q.ref, q.qtext, q.body, q.created_at, q.answer, q.answered_at, s.name, c.name AS class_name FROM questions q JOIN students s ON s.id = q.student_id " +
          `JOIN classes c ON c.id = s.class_id ${all ? "" : "WHERE q.answer IS NULL "}ORDER BY q.id DESC LIMIT 200`,
      )
      .all()
  ).results;
}

// ---------------------------------------------------------------------------
// Sertifikat: hamma darslar «o'qidim» deb belgilangan bo'lsa (o'quvchining saqlangan progressidan).

export async function myCertificate(database: D1, student: StudentRow) {
  const total = allLessons().length;
  const state = await database.prepare("SELECT progress FROM student_state WHERE student_id = ?").bind(student.id).first<{ progress: string }>();
  let done = 0;
  try {
    const progress = state ? (JSON.parse(state.progress) as { done?: Record<string, unknown> }) : null;
    const codes = new Set(allLessons().map(({ lesson }) => lesson.code));
    done = Object.entries(progress?.done ?? {}).filter(([code, value]) => value === true && codes.has(code)).length;
  } catch {
    done = 0;
  }
  if (done < total) return { ok: false, ready: false, done, total };
  let cert = await database.prepare("SELECT * FROM certs WHERE student_id = ?").bind(student.id).first<{ code: string; name: string; lessons: number; created_at: number }>();
  if (!cert) {
    await database.prepare("INSERT OR IGNORE INTO certs (code, student_id, name, lessons, created_at) VALUES (?, ?, ?, ?, ?)").bind(certCode(), student.id, student.name, total, now()).run();
    cert = await database.prepare("SELECT * FROM certs WHERE student_id = ?").bind(student.id).first<{ code: string; name: string; lessons: number; created_at: number }>();
  }
  if (!cert) return { ok: false, ready: false, done, total };
  return { ok: true, ready: true, code: cert.code, name: cert.name, n: cert.lessons, date: new Date(cert.created_at).toISOString().slice(0, 10), done, total };
}

export async function findCert(database: D1, code: string) {
  return database.prepare("SELECT code, name, lessons, created_at FROM certs WHERE code = ?").bind(code).first<{ code: string; name: string; lessons: number; created_at: number }>();
}
