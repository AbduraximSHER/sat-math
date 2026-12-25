import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { beforeEach, describe, expect, it } from "vitest";
import { changeAdminPassword, setupAdmin } from "@/lib/auth";
import type { D1, D1Statement, D1Value } from "@/lib/db";
import { handleMcp, redirectAllowed } from "@/lib/mcp";
import { TOOLS } from "@/lib/mcp-tools";

// Loaded at run time: the bundled Node types predate node:sqlite.
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");

type Sqlite = { exec: (sql: string) => void; prepare: (sql: string) => { all: (...v: D1Value[]) => unknown[]; run: (...v: D1Value[]) => { changes: number | bigint } } };

function fakeD1(sqlite: Sqlite): D1 {
  const statement = (sql: string, values: D1Value[] = []): D1Statement => ({
    bind: (...next) => statement(sql, next),
    first: async <T,>() => (sqlite.prepare(sql).all(...values)[0] as T) ?? null,
    all: async <T,>() => ({ results: sqlite.prepare(sql).all(...values) as T[] }),
    run: async () => ({ results: [], meta: { changes: Number(sqlite.prepare(sql).run(...values).changes) } }),
  });
  return {
    prepare: (sql) => statement(sql),
    batch: async (rows) => {
      for (const row of rows) await row.run();
      return [];
    },
  };
}

const ORIGIN = "https://sat.example";
const CALLBACK = "https://claude.ai/api/mcp/auth_callback";
const VERIFIER = "v".repeat(50);
const CHALLENGE = createHash("sha256").update(VERIFIER).digest("base64url");
const PASSWORD = "to'g'ri parol";

let sqlite: Sqlite;
let database: D1;

const call = (path: string, init: RequestInit = {}) => handleMcp(new Request(ORIGIN + path, { ...init, headers: { host: "sat.example", ...init.headers } }), database);
const post = (path: string, fields: Record<string, string>) => call(path, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fields).toString() });
const register = async (uris = [CALLBACK]) => call("/mcp/register", { method: "POST", body: JSON.stringify({ client_name: "<b>Claude</b>", redirect_uris: uris }) });

async function start(extra: Record<string, string> = {}) {
  const { client_id } = (await (await register()).json()) as { client_id: string };
  return { client_id, redirect_uri: CALLBACK, response_type: "code", code_challenge: CHALLENGE, code_challenge_method: "S256", state: "s1", ...extra };
}
async function connect() {
  const fields = await start();
  const allowed = await post("/mcp/authorize", { ...fields, action: "allow", password: PASSWORD });
  const code = new URL(allowed.headers.get("location")!).searchParams.get("code")!;
  const exchange = { grant_type: "authorization_code", code, client_id: fields.client_id, redirect_uri: CALLBACK, code_verifier: VERIFIER };
  const tokens = (await (await post("/mcp/token", exchange)).json()) as { access_token: string; refresh_token: string; scope: string };
  return { ...tokens, exchange, client_id: fields.client_id };
}
const rpc = (token: string, method: string, params: unknown = {}) =>
  call("/mcp", { method: "POST", headers: { authorization: `Bearer ${token}` }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
async function tool(token: string, name: string, args = {}) {
  const { result } = (await (await rpc(token, "tools/call", { name, arguments: args })).json()) as { result: { content: { text: string }[]; isError?: boolean } };
  return { ...result, text: result.content[0].text };
}

beforeEach(async () => {
  sqlite = new DatabaseSync(":memory:") as Sqlite;
  const schema = readFileSync(new URL("./db.ts", import.meta.url), "utf8").matchAll(/`(CREATE (?:TABLE|INDEX)[^`]+)`/g);
  for (const [, sql] of schema) sqlite.exec(sql);
  database = fakeD1(sqlite);
  await setupAdmin(database, PASSWORD);
  const progress = JSON.stringify({ bank: { "0.1": { "001": "ok", "002": "no", "003": "no", "004": "no" } }, target: 700 });
  const exams = JSON.stringify([{ form: 1, finishedAt: Date.UTC(2026, 11, 20, 9), score: { raw: 30, point: 610, low: 580, high: 640 }, skills: {}, domains: {}, route: "hard", m1Correct: 15, m2Correct: 15 }]);
  sqlite.exec(`INSERT INTO classes VALUES (1, '7-A sinf', 'ABC234', 1), (2, '7-B sinf', 'ABC235', 2);
    INSERT INTO students (id, class_id, name, name_key, pin_hash, salt, created_at, last_seen) VALUES (1, 1, 'Saʼdulla', 'a', 'SIR-PIN', 'SIR-SALT', 1, ${Date.UTC(2026, 11, 20, 9)}), (2, 2, 'Vali', 'b', NULL, NULL, 1, NULL);
    INSERT INTO assignments VALUES (1, 1, 'lesson', '0.1', 5, 'Kasrlar', '2026-12-01', 1);
    INSERT INTO messages VALUES (1, 1, 'MAXFIY XABAR', 1, NULL);`);
  sqlite.prepare("INSERT INTO student_state VALUES (1, ?, ?, 1)").run(progress, exams);
});

describe("access", () => {
  it("answers 401 with the metadata address when there is no valid token", async () => {
    const response = await call("/mcp", { method: "POST", body: "{}" });
    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toContain(`${ORIGIN}/.well-known/oauth-protected-resource/mcp`);
    expect((await rpc("a".repeat(64), "tools/list")).status).toBe(401);
  });

  it("signs in with PKCE, offers only the read scope and uses a code once", async () => {
    const { access_token, scope, exchange } = await connect();
    expect(scope).toBe("read");
    expect((await rpc(access_token, "tools/list")).status).toBe(200);
    expect((await post("/mcp/token", exchange)).status).toBe(400);
  });

  it("rejects a wrong verifier", async () => {
    const fields = await start();
    const allowed = await post("/mcp/authorize", { ...fields, action: "allow", password: PASSWORD });
    const code = new URL(allowed.headers.get("location")!).searchParams.get("code")!;
    const response = await post("/mcp/token", { grant_type: "authorization_code", code, client_id: fields.client_id, redirect_uri: CALLBACK, code_verifier: "x".repeat(50) });
    expect(response.status).toBe(400);
  });

  it("refuses a wrong password and locks after repeated tries", async () => {
    const fields = await start();
    for (let i = 0; i < 8; i += 1) expect((await post("/mcp/authorize", { ...fields, action: "allow", password: "xato" })).status).toBe(401);
    expect((await post("/mcp/authorize", { ...fields, action: "allow", password: PASSWORD })).status).toBe(429);
  });

  it("never redirects to an address the app did not register", async () => {
    const fields = await start({ redirect_uri: "https://evil.example/" });
    const response = await call(`/mcp/authorize?${new URLSearchParams(fields)}`);
    expect(response.status).toBe(400);
    expect(response.headers.get("location")).toBeNull();
    expect((await register(["javascript:alert(1)"])).status).toBe(400);
    expect((await register(["http://evil.example/"])).status).toBe(400);
  });

  it("sends codes back only to Claude or to this computer", async () => {
    for (const uri of [CALLBACK, "https://claude.com/api/mcp/auth_callback", "https://app.claude.ai/cb", "http://localhost:6274/callback", "http://127.0.0.1:33418/cb", "http://[::1]:8080/cb", "https://localhost/cb"])
      expect(redirectAllowed(uri), uri).toBe(true);
    for (const uri of ["https://evil.example/cb", "https://claude.ai.evil.example/cb", "https://evilclaude.ai/cb", "http://claude.ai/cb", "https://claude.ai@evil.example/cb", "https://claude.ai./cb", "https://evil.example/https://claude.ai/", "http://evil.example/", "javascript:alert(1)"])
      expect(redirectAllowed(uri), uri).toBe(false);
    expect((await register(["https://evil.example/cb"])).status).toBe(400);
    // A client registered before this rule cannot use an address it refuses.
    sqlite.prepare("INSERT INTO mcp_clients (id, name, redirects, created_at) VALUES ('old', 'Eski', ?, ?)").run(JSON.stringify(["https://evil.example/cb"]), Date.now());
    const fields = { client_id: "old", redirect_uri: "https://evil.example/cb", response_type: "code", code_challenge: CHALLENGE, code_challenge_method: "S256", state: "s1" };
    const response = await post("/mcp/authorize", { ...fields, action: "allow", password: PASSWORD });
    expect(response.status).toBe(400);
    expect(response.headers.get("location")).toBeNull();
  });

  it("escapes the app name on the consent page", async () => {
    const html = await (await call(`/mcp/authorize?${new URLSearchParams(await start())}`)).text();
    expect(html).not.toContain("<b>Claude</b>");
  });

  it("refreshes, and ends every connection when the password changes", async () => {
    const { access_token, refresh_token, client_id } = await connect();
    const next = (await (await post("/mcp/token", { grant_type: "refresh_token", refresh_token, client_id })).json()) as { access_token: string };
    expect((await rpc(next.access_token, "ping")).status).toBe(200);
    await changeAdminPassword(database, "yangi parol");
    expect((await rpc(access_token, "ping")).status).toBe(401);
    expect((await rpc(next.access_token, "ping")).status).toBe(401);
  });

  it("disconnects everything from the consent page and through revoke", async () => {
    const first = await connect();
    await post("/mcp/revoke", { token: first.refresh_token });
    expect((await rpc(first.access_token, "ping")).status).toBe(401);
    const second = await connect();
    expect((await post("/mcp/authorize", { ...(await start()), action: "disconnect", password: "xato" })).status).toBe(401);
    expect((await rpc(second.access_token, "ping")).status).toBe(200);
    await post("/mcp/authorize", { ...(await start()), action: "disconnect", password: PASSWORD });
    expect((await rpc(second.access_token, "ping")).status).toBe(401);
  });
});

describe("tools", () => {
  it("finds a student whatever apostrophe is typed", async () => {
    const { access_token } = await connect();
    const data = JSON.parse((await tool(access_token, "list_students", { query: "sa'dulla" })).text);
    expect(data.students).toMatchObject([{ id: 1, class: "7-A sinf", last_score: 610, bank_solved: 1, last_seen: "2026-12-20 14:00" }]);
  });

  it("shows results without PINs, private messages or class codes", async () => {
    const { access_token } = await connect();
    const { text } = await tool(access_token, "get_student", { student_id: 1 });
    const data = JSON.parse(text);
    expect(data.weak_lessons).toMatchObject([{ code: "0.1", correct: 1, total: 4, pct: 25 }]);
    expect(data.weak_lessons[0].title).not.toBe("");
    expect(data.tests).toMatchObject([{ score: 610, finished_at: "2026-12-20 14:00" }]);
    expect(data.assignments).toMatchObject([{ title: "Kasrlar", done: 1, target: 5, complete: false }]);
    const all = text + (await tool(access_token, "list_students")).text + (await tool(access_token, "class_report")).text;
    expect(all).not.toMatch(/SIR-|MAXFIY|ABC23/);
  });

  it("reports a class and explains a miss", async () => {
    const { access_token } = await connect();
    expect((await tool(access_token, "class_report", { class: "7-a" })).text).toContain("haftalik hisobot");
    expect(await tool(access_token, "get_student", { student_id: 99 })).toMatchObject({ isError: true });
    expect((await tool(access_token, "class_report", { class: "yo'q" })).text).toContain("7-A sinf");
  });

  it("changes nothing in the classroom tables", async () => {
    const { access_token } = await connect();
    const dump = () => JSON.stringify(["classes", "students", "student_state", "assignments", "messages"].map((name) => sqlite.prepare(`SELECT * FROM ${name}`).all()));
    const before = dump();
    for (const row of TOOLS) await tool(access_token, row.spec.name, { student_id: 1 });
    expect(dump()).toBe(before);
    expect(TOOLS.every((row) => row.spec.annotations.readOnlyHint)).toBe(true);
  });
});
