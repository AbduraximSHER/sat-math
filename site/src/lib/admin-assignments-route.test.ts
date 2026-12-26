// The admin action route's bulk and due-date actions, against an in-memory SQLite database.
import { createRequire } from "node:module";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { D1, D1Statement, D1Value } from "@/lib/db";
import { exams } from "@/lib/exam";
import { allLessons } from "@/lib/guide";

const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");
type Sqlite = { exec: (sql: string) => void; prepare: (sql: string) => { all: (...v: D1Value[]) => unknown[]; run: (...v: D1Value[]) => { changes: number | bigint } } };

let sqlite: Sqlite;
let admin = true;
function fakeD1(): D1 {
  const statement = (sql: string, values: D1Value[] = []): D1Statement => ({
    bind: (...next) => statement(sql, next),
    first: async <T,>() => (sqlite.prepare(sql).all(...values)[0] as T) ?? null,
    all: async <T,>() => ({ results: sqlite.prepare(sql).all(...values) as T[] }),
    run: async () => ({ results: [], meta: { changes: Number(sqlite.prepare(sql).run(...values).changes) } }),
  });
  return { prepare: (sql) => statement(sql), batch: async (list: D1Statement[]) => Promise.all(list.map((row) => row.run())) } as D1;
}
vi.mock("@/lib/db", async (original) => ({ ...(await original<typeof import("@/lib/db")>()), db: async () => fakeD1() }));
vi.mock("@/lib/auth", async (original) => ({ ...(await original<typeof import("@/lib/auth")>()), isAdmin: async () => admin }));

const { POST } = await import("@/app/api/admin/action/route");
const call = async (body: unknown) => {
  const response = await POST(new NextRequest("https://x.test/api/admin/action", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }));
  return { status: response.status, data: (await response.json()) as Record<string, unknown> };
};
const rows = () => sqlite.prepare("SELECT class_id, kind, ref, target, due FROM assignments ORDER BY class_id, ref").all() as { class_id: number; kind: string; ref: string; target: number; due: string | null }[];
const form = (index: number) => String(exams.forms[index]!.form);
const lesson = allLessons()[0]!.lesson.code;

beforeEach(() => {
  admin = true;
  sqlite = new DatabaseSync(":memory:");
  sqlite.exec("CREATE TABLE classes (id INTEGER PRIMARY KEY, name TEXT, code TEXT, created_at INTEGER)");
  sqlite.exec("CREATE TABLE assignments (id INTEGER PRIMARY KEY, class_id INTEGER, kind TEXT, ref TEXT, target INTEGER, title TEXT, due TEXT, created_at INTEGER)");
  sqlite.exec("INSERT INTO classes (id, name, code, created_at) VALUES (1, 'A', 'AAAAAA', 1), (2, 'B', 'BBBBBB', 1)");
});

describe("admin bulk assignments", () => {
  it("needs the teacher's session", async () => {
    admin = false;
    expect((await call({ type: "createAssignments", classIds: [1], kind: "test", refs: [form(0)] })).status).toBe(401);
    expect((await call({ type: "updateAssignment", id: 1, due: "2027-01-01" })).status).toBe(401);
    expect(rows()).toEqual([]);
  });

  it("opens two variants for two classes and does not duplicate one already given", async () => {
    sqlite.exec(`INSERT INTO assignments (class_id, kind, ref, target, title, created_at) VALUES (1, 'test', '${form(0)}', 1, 't', 1)`);
    const result = await call({ type: "createAssignments", classIds: [1, 2, 99], kind: "test", refs: [form(0), form(1)], due: "2027-01-10" });
    expect(result).toEqual({ status: 200, data: { ok: true, made: 3, skipped: 1 } });
    expect(rows().map((row) => `${row.class_id}:${row.ref}`)).toEqual([`1:${form(0)}`, `1:${form(1)}`, `2:${form(0)}`, `2:${form(1)}`]);
  });

  it("refuses bad input without writing anything", async () => {
    expect((await call({ type: "createAssignments", classIds: [99], kind: "lesson", refs: [lesson] })).status).toBe(400);
    expect((await call({ type: "createAssignments", classIds: [1], kind: "lesson", refs: ["zz"] })).status).toBe(400);
    expect(rows()).toEqual([]);
  });

  it("changes and clears a due date", async () => {
    await call({ type: "createAssignments", classIds: [1], kind: "lesson", refs: [lesson], target: 5, due: "2027-01-05" });
    const id = (sqlite.prepare("SELECT id FROM assignments").all()[0] as { id: number }).id;
    expect((await call({ type: "updateAssignment", id, due: "2027-01-09" })).data).toEqual({ ok: true });
    expect(rows()[0]).toMatchObject({ target: 5, due: "2027-01-09" });
    await call({ type: "updateAssignment", id, due: "" });
    expect(rows()[0]!.due).toBeNull();
    expect((await call({ type: "updateAssignment", id: 999, due: "2027-01-09" })).status).toBe(404);
  });
});
