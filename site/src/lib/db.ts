import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Cloudflare D1, the classroom database.
 *
 * The Worker gets a D1 binding named DB (see wrangler.jsonc). Wrangler creates
 * the database on the first deploy; the tables below are created here on the
 * first request, so there is no migration step to run by hand. Without the
 * binding (next build, tests, a copy deployed without it) every helper reports
 * "no database" and the admin pages say so instead of failing.
 */

export type D1Value = string | number | null;
export type D1Result<T> = { results: T[]; meta?: { changes?: number; last_row_id?: number } };
export type D1Statement = {
  bind: (...values: D1Value[]) => D1Statement;
  first: <T = Record<string, unknown>>() => Promise<T | null>;
  all: <T = Record<string, unknown>>() => Promise<D1Result<T>>;
  run: () => Promise<D1Result<unknown>>;
};
export type D1 = {
  prepare: (sql: string) => D1Statement;
  batch: (statements: D1Statement[]) => Promise<D1Result<unknown>[]>;
};

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS admin (
     id INTEGER PRIMARY KEY CHECK (id = 1),
     pass_hash TEXT NOT NULL,
     salt TEXT NOT NULL,
     created_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS sessions (
     token_hash TEXT PRIMARY KEY,
     kind TEXT NOT NULL CHECK (kind IN ('admin', 'student')),
     student_id INTEGER,
     expires_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS classes (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     name TEXT NOT NULL,
     code TEXT NOT NULL UNIQUE,
     created_at INTEGER NOT NULL
   )`,
  // The lesson from which a class opens lessons one after another; no row means all are open.
  `CREATE TABLE IF NOT EXISTS class_gates (
     class_id INTEGER PRIMARY KEY REFERENCES classes(id) ON DELETE CASCADE,
     start TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS students (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
     name TEXT NOT NULL,
     name_key TEXT NOT NULL,
     pin_hash TEXT,
     salt TEXT,
     failed INTEGER NOT NULL DEFAULT 0,
     locked_until INTEGER NOT NULL DEFAULT 0,
     created_at INTEGER NOT NULL,
     last_seen INTEGER,
     UNIQUE (class_id, name_key)
   )`,
  `CREATE TABLE IF NOT EXISTS student_state (
     student_id INTEGER PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
     progress TEXT NOT NULL,
     exams TEXT NOT NULL,
     updated_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS assignments (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
     kind TEXT NOT NULL CHECK (kind IN ('lesson', 'sat', 'test')),
     ref TEXT NOT NULL,
     target INTEGER NOT NULL,
     title TEXT NOT NULL,
     due TEXT,
     created_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS announcements (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     class_id INTEGER REFERENCES classes(id) ON DELETE CASCADE,
     text TEXT NOT NULL,
     created_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS messages (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
     text TEXT NOT NULL,
     created_at INTEGER NOT NULL,
     read_at INTEGER
   )`,
  `CREATE TABLE IF NOT EXISTS reports (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     kind TEXT NOT NULL CHECK (kind IN ('bank', 'sat')),
     ref TEXT NOT NULL,
     text TEXT NOT NULL,
     student_id INTEGER REFERENCES students(id) ON DELETE SET NULL,
     created_at INTEGER NOT NULL,
     resolved_at INTEGER
   )`,
  `CREATE TABLE IF NOT EXISTS throttle (
     key TEXT PRIMARY KEY,
     failed INTEGER NOT NULL DEFAULT 0,
     locked_until INTEGER NOT NULL DEFAULT 0,
     updated_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS app_push (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     title TEXT NOT NULL,
     body TEXT NOT NULL,
     link TEXT NOT NULL DEFAULT '',
     created_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS app_time (
     student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
     day TEXT NOT NULL,
     sec INTEGER NOT NULL DEFAULT 0,
     goal INTEGER NOT NULL DEFAULT 0,
     updated_at INTEGER NOT NULL,
     PRIMARY KEY (student_id, day)
   )`,
  // Darsda (Android ilova 2.1): jonli viktorina, QR davomat, o'qituvchiga savol, sertifikat.
  `CREATE TABLE IF NOT EXISTS live_sessions (
     id TEXT PRIMARY KEY,
     code TEXT NOT NULL,
     title TEXT NOT NULL,
     class_id INTEGER,
     qs TEXT NOT NULL,
     secs INTEGER NOT NULL,
     state TEXT NOT NULL,
     qi INTEGER NOT NULL,
     q_at INTEGER,
     created_at INTEGER NOT NULL,
     ended_at INTEGER
   )`,
  `CREATE TABLE IF NOT EXISTS live_players (
     sid TEXT NOT NULL,
     student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
     name TEXT NOT NULL,
     joined_at INTEGER NOT NULL,
     PRIMARY KEY (sid, student_id)
   )`,
  `CREATE TABLE IF NOT EXISTS live_answers (
     sid TEXT NOT NULL,
     student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
     qi INTEGER NOT NULL,
     choice INTEGER NOT NULL,
     ok INTEGER NOT NULL,
     ms INTEGER NOT NULL,
     pts INTEGER NOT NULL,
     PRIMARY KEY (sid, student_id, qi)
   )`,
  `CREATE TABLE IF NOT EXISTS att_lessons (
     id TEXT PRIMARY KEY,
     class_id INTEGER REFERENCES classes(id) ON DELETE CASCADE,
     title TEXT NOT NULL,
     secret TEXT NOT NULL,
     created_at INTEGER NOT NULL,
     ended_at INTEGER
   )`,
  `CREATE TABLE IF NOT EXISTS att_marks (
     lesson TEXT NOT NULL,
     student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
     name TEXT NOT NULL,
     at INTEGER NOT NULL,
     how TEXT NOT NULL,
     PRIMARY KEY (lesson, student_id)
   )`,
  `CREATE TABLE IF NOT EXISTS questions (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
     ref TEXT,
     qtext TEXT,
     body TEXT NOT NULL,
     created_at INTEGER NOT NULL,
     answer TEXT,
     answered_at INTEGER,
     seen INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE TABLE IF NOT EXISTS certs (
     code TEXT PRIMARY KEY,
     student_id INTEGER NOT NULL UNIQUE REFERENCES students(id) ON DELETE CASCADE,
     name TEXT NOT NULL,
     lessons INTEGER NOT NULL,
     created_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS settings (
     key TEXT PRIMARY KEY,
     value TEXT NOT NULL
   )`,
  // Daraja aniqlash testi (/daraja): one row per finished test; a retake row lets the student take it once more.
  `CREATE TABLE IF NOT EXISTS placements (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
     level INTEGER NOT NULL,
     outcome TEXT NOT NULL,
     answers TEXT NOT NULL,
     created_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS placement_retakes (
     student_id INTEGER PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
     created_at INTEGER NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS placements_student ON placements(student_id, id)`,
  `CREATE INDEX IF NOT EXISTS live_code ON live_sessions(code, created_at)`,
  `CREATE INDEX IF NOT EXISTS att_student ON att_marks(student_id, at)`,
  `CREATE INDEX IF NOT EXISTS questions_student ON questions(student_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS students_class ON students(class_id)`,
  `CREATE INDEX IF NOT EXISTS messages_student ON messages(student_id)`,
  `CREATE INDEX IF NOT EXISTS assignments_class ON assignments(class_id)`,
];

let ready: Promise<void> | null = null;

/** The database, with its tables in place, or null when this Worker has no D1 binding. */
export async function db(): Promise<D1 | null> {
  let database: D1 | undefined;
  try {
    database = (getCloudflareContext().env as unknown as { DB?: D1 }).DB;
  } catch {
    return null;
  }
  if (!database) return null;
  ready ??= database
    .batch(SCHEMA.map((sql) => database.prepare(sql)))
    .then(() => undefined)
    .catch((error) => {
      ready = null;
      throw error;
    });
  await ready;
  return database;
}

export const now = () => Date.now();
