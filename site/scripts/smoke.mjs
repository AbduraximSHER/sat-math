// Smoke test against a running worker (wrangler dev) or any deployed copy.
//   node scripts/smoke.mjs http://127.0.0.1:8787
// Checks the pages and APIs the classroom depends on, on the real Workers runtime.

const base = (process.argv[2] ?? "http://127.0.0.1:8787").replace(/\/$/, "");
const failures = [];

async function waitForServer() {
  for (let attempt = 0; attempt < 90; attempt += 1) {
    try {
      const response = await fetch(base);
      if (response.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`no answer from ${base}`);
}

let asTeacher = {};
async function expectPage(path, status, text, headers = asTeacher) {
  const response = await fetch(base + path, { headers, redirect: "manual" });
  // React separates adjacent text with <!-- -->; read the text as a person would.
  const body = (await response.text()).replaceAll("<!-- -->", "");
  if (response.status !== status) failures.push(`${path}: status ${response.status}, expected ${status}`);
  else if (text && !body.includes(text)) failures.push(`${path}: missing ${JSON.stringify(text)}`);
  else console.log(`ok  ${status} ${path}`);
}

async function expectJson(label, request, check) {
  const response = await fetch(base + request.path, {
    method: request.method ?? "GET",
    headers: { "Content-Type": "application/json", ...(request.headers ?? (request.visitor ? {} : asTeacher)) },
    body: request.body ? JSON.stringify(request.body) : undefined,
  });
  const data = await response.json().catch(() => null);
  const problem = check(response, data);
  if (problem) failures.push(`${label}: ${problem}`);
  else console.log(`ok  ${label}`);
}

await waitForServer();

// The teacher's session (admin password set up here on the fresh local database). Lessons and tests are
// for signed-in students and the teacher only (middleware.ts), so the page checks below run as the teacher.
const setup = await fetch(base + "/api/admin/session", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ action: "setup", password: "smoke-" + crypto.randomUUID() }),
});
const adminCookie = (setup.headers.get("set-cookie") ?? "").split(";")[0];
if (!setup.ok || !adminCookie) failures.push(`admin setup: got ${setup.status}`);
asTeacher = { Cookie: adminCookie };

// A visitor who is not signed in is sent to the sign-in page and gets no questions.
for (const path of ["/darslar", "/dars/2.6", "/test", "/test/1", "/mini", "/mashq", "/diagnostika", "/daraja", "/takrorlash", "/varaq", "/formulalar", "/darsda"]) {
  const response = await fetch(base + path, { redirect: "manual" });
  const where = response.headers.get("location") ?? "";
  if (response.status !== 307 || !where.includes("/kirish?next=")) failures.push(`visitor ${path}: got ${response.status} ${where}`);
  else console.log(`ok  visitor ${path} -> sign-in`);
}
for (const [label, path, body] of [
  ["bank", "/api/bank?code=1.9", null],
  ["sat topic", "/api/sat?topic=slope", null],
  ["diagnostic", "/api/diagnostic", { form: 1, answers: {} }],
  ["placement", "/api/placement", { answers: {} }],
  ["search index", "/search-index.json", null],
]) {
  await expectJson(`visitor: no ${label}`, { path, method: body ? "POST" : "GET", body: body ?? undefined, visitor: true }, (r) => (r.status === 401 ? null : `got ${r.status}`));
}
await expectJson("visitor: mini-test closed while everything is closed", { path: "/api/check", method: "POST", visitor: true, body: { mini: true, answers: {} } }, (r, d) =>
  r.status === 403 && d?.hold === true ? null : `got ${r.status}`,
);
await expectJson("visitor (app): SAT answer still checks", { path: "/api/sat", method: "POST", visitor: true, body: { id: "slope-11", choice: "A" } }, (r) => (r.ok ? null : `got ${r.status}`));
await expectPage("/", 200, "SAT Math", {});
await expectPage("/kirish", 200, "Sinf kodi", {});

await expectPage("/", 200, "SAT Math");
await expectPage("/darslar", 200, "Kasr malakasi");
await expectPage("/diagnostika", 200, "Diagnostika testi");
await expectPage("/daraja", 200, "Daraja aniqlash testi");
await expectPage("/dars/0.1", 200, "DARS 0.1");
await expectPage("/dars/2.6", 200, "Burchak koeffitsienti");
await expectPage("/dars/1.10", 200, "DARS 1.10");
await expectPage("/dars/6.4", 200, "DARS 6.4");
await expectPage("/dars/9.9", 404);
await expectPage("/mini", 200, "Mini-test");
await expectPage("/mashq?dars=1.9", 200, "Mashq rejimi");
await expectPage("/natijam", 200, "Zaif mavzular");
await expectPage("/mashq/sat", 200, "SAT uslubida");
await expectPage("/takrorlash", 200, "Takrorlash");
await expectPage("/test", 200, "To'liq amaliy test");
await expectPage("/test/1", 200, "1-variant");
await expectPage("/test/9", 404);
await expectPage("/lugat", 200, "Atamalar");

await expectJson("mcp metadata", { path: "/.well-known/oauth-protected-resource/mcp" }, (response, data) =>
  response.status === 200 && data?.resource === `${base}/mcp` ? null : `status ${response.status}, resource ${data?.resource}`,
);
await expectJson("mcp is closed without a token", { path: "/mcp", method: "POST", body: { jsonrpc: "2.0", id: 1, method: "tools/list" } }, (response, data) =>
  (response.status === 401 || response.status === 503) && !data?.result ? null : `status ${response.status}`,
);
await expectPage("/formulalar", 200, "Formula varaqasi");
await expectPage("/varaq?dars=3.2&soni=5&variant=7", 200, "Dars 3.2");
await expectPage("/varaq?dars=1.7&gacha=1.10&daraja=oson,orta&soni=40", 200, "Darslar 1.7–1.10");
await expectPage("/search-index.json", 200, "\"kind\"");
await expectPage("/sitemap.xml", 200, "/dars/5.7");
await expectPage("/manifest.webmanifest", 200, "SAT Math");
await expectPage("/figures/parabola.svg", 200, "<svg");
await expectPage("/sw.js", 200, "sat-math-v1");
await expectPage("/sw.js", 200, "startsWith(\"/downloads/\")");

// Video lessons must be seekable: the route has to answer Range requests with 206.
{
  const response = await fetch(`${base}/video/Dars-1.9.mp4`, { headers: { Range: "bytes=1000-1999" } });
  const bytes = (await response.arrayBuffer()).byteLength;
  if (response.status !== 206 || bytes !== 1000 || !/^bytes 1000-1999\/\d+$/.test(response.headers.get("content-range") ?? "")) {
    failures.push(`video range: status ${response.status}, ${bytes} bytes, content-range ${response.headers.get("content-range")}`);
  } else console.log("ok  206 /video/Dars-1.9.mp4 (range)");
  const nothing = await fetch(`${base}/video/Dars-1.9.mp4`, { headers: { Range: "bytes=999999999-" } });
  if (nothing.status !== 416) failures.push(`video range past end: status ${nothing.status}, expected 416`);
  else console.log("ok  416 /video/Dars-1.9.mp4 (past the end)");
  await nothing.arrayBuffer();
}

await expectJson("check: correct answer", { path: "/api/check", method: "POST", body: { code: "1.1", id: "001", answer: "1" } }, (r, d) =>
  r.ok && d?.result === "correct" ? null : `got ${r.status} ${JSON.stringify(d)}`,
);
await expectJson("check: wrong answer", { path: "/api/check", method: "POST", body: { code: "1.1", id: "001", answer: "2" } }, (r, d) =>
  r.ok && d?.result === "incorrect" ? null : `got ${r.status} ${JSON.stringify(d)}`,
);
await expectJson("check: wrong answer stays closed", { path: "/api/check", method: "POST", body: { code: "1.1", id: "001", answer: "2" } }, (r, d) =>
  d && !("solution" in d) ? null : "solution sent without reveal",
);
await expectJson("check: reveal after a wrong answer", { path: "/api/check", method: "POST", body: { code: "1.1", id: "001", answer: "2", reveal: true } }, (r, d) =>
  r.ok && d?.result === "incorrect" && typeof d?.solution?.solutionUz === "string" && !("check" in d.solution) ? null : `got ${r.status} ${JSON.stringify(d)}`,
);
await expectJson("check: no reveal with a correct answer", { path: "/api/check", method: "POST", body: { code: "1.1", id: "001", answer: "1", reveal: true } }, (r, d) =>
  r.ok && d?.result === "correct" && !("solution" in d) ? null : `got ${r.status} ${JSON.stringify(d)}`,
);
await expectJson("bank: prompts without answers", { path: "/api/bank?code=1.9" }, (r, d) =>
  r.ok && d?.bank?.length === 100 && !JSON.stringify(d).includes("solution") ? null : `got ${r.status}`,
);
await expectJson("check: mini-test", { path: "/api/check", method: "POST", body: { mini: true, answers: { 1: "11/10", 19: "48π" } } }, (r, d) =>
  r.ok && d?.results?.["1"]?.result === "correct" && d?.results?.["19"]?.result === "correct" ? null : `got ${r.status}`,
);
await expectJson("keys: worksheet answers are the teacher's", { visitor: true, path: "/api/keys?codes=1.7,1.8" }, (r, d) =>
  r.status === 401 && !d?.answers ? null : `got ${r.status}`,
);
await expectJson("keys: no grading specs leak", { path: "/api/keys?code=2.6" }, (r, d) => {
  if (r.status === 401) return null; // a TEACHER_PIN is set on this worker
  if (!r.ok) return `status ${r.status}`;
  if (d.bank?.length !== 100) return "bank keys missing";
  return d.bank.some((row) => "check" in row) ? "grading spec sent to the browser" : null;
});
await expectJson("diagnostic: grades 15 questions", { path: "/api/diagnostic", method: "POST", body: { form: 1, answers: {} } }, (r, d) =>
  r.status !== 200 ? `status ${r.status}` : Object.keys(d.results).length !== 15 ? "expected 15 results" : null,
);
await expectJson("placement: asks for the first stage", { path: "/api/placement", method: "POST", body: { answers: {} } }, (r, d) =>
  r.ok && d?.done === false && d?.stage === 1 ? null : `got ${r.status} ${JSON.stringify(d)}`,
);
await expectJson(
  "placement: six blanks end at level 1 for a visitor",
  { path: "/api/placement", method: "POST", body: { answers: Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`p1-0${n}`, ""])) } },
  (r, d) => (r.ok && d?.done === true && d?.outcome?.level === 1 && d?.saved === false && Object.keys(d.results).length === 6 ? null : `got ${r.status} ${JSON.stringify(d).slice(0, 200)}`),
);
// Full tests open only through the teacher's "test" assignments (lib/test-lock.ts): a visitor is refused,
// the teacher (admin session, set up here on the fresh local database) can take any variant.
await expectJson("exam: closed to a visitor who is not signed in", { path: "/api/exam", method: "POST", visitor: true, body: { form: 1, step: "route", m1: {} } }, (r, d) =>
  r.status === 403 && d?.error === "locked" && !("route" in (d ?? {})) ? null : `got ${r.status} ${JSON.stringify(d)}`,
);
await expectJson("exam: route step sends no answers", { path: "/api/exam", method: "POST", headers: asTeacher, body: { form: 1, step: "route", m1: {} } }, (r, d) =>
  r.ok && d?.route === "easy" && Object.keys(d).length === 1 ? null : `got ${r.status} ${JSON.stringify(d)}`,
);
await expectJson("exam: finish grades both modules", { path: "/api/exam", method: "POST", headers: asTeacher, body: { form: 1, step: "finish", m1: {}, m2: {} } }, (r, d) =>
  r.ok && Object.keys(d?.results ?? {}).length === 44 && d?.score?.point === 200 ? null : `got ${r.status} ${JSON.stringify(d).slice(0, 200)}`,
);
await expectJson("sat: topic without answers", { path: "/api/sat?topic=slope" }, (r, d) =>
  r.ok && d?.items?.length === 18 && !JSON.stringify(d).includes("solutionEn") && !JSON.stringify(d).includes('"correct"') ? null : `got ${r.status}`,
);
await expectJson("sat: check a choice", { path: "/api/sat", method: "POST", body: { id: "slope-11", choice: "A" } }, (r, d) =>
  r.ok && ["correct", "incorrect"].includes(d?.result) && /^[A-D]$/.test(d?.correct) && typeof d?.solutionUz === "string" ? null : `got ${r.status} ${JSON.stringify(d)}`,
);
await expectJson("sat: rejects a bad choice", { path: "/api/sat", method: "POST", body: { id: "slope-11", choice: "E" } }, (r) =>
  r.status === 400 ? null : `got ${r.status}`,
);
await expectPage("/admin", 200, "Admin panel");
await expectPage("/kirish", 200, "Sinf kodi");
await expectJson("classroom: status", { visitor: true, path: "/api/me" }, (r, d) =>
  r.ok && typeof d?.database === "boolean" && d?.student === null ? null : `got ${r.status} ${JSON.stringify(d)}`,
);
await expectJson("admin: data needs sign-in", { visitor: true, path: "/api/admin/data" }, (r) => ([401, 503].includes(r.status) ? null : `got ${r.status}`));
await expectJson("admin: actions need sign-in", { visitor: true, path: "/api/admin/action", method: "POST", body: { type: "createClass", name: "x" } }, (r) =>
  [401, 503].includes(r.status) ? null : `got ${r.status}`,
);
await expectJson("student: unknown class code", { path: "/api/me", method: "POST", body: { action: "login", code: "ZZZZZZ", name: "Smoke", pin: "1234" } }, (r, d) =>
  (r.status === 401 && d?.error === "no-class") || r.status === 503 ? null : `got ${r.status} ${JSON.stringify(d)}`,
);
await expectJson("admin: messages need sign-in", { visitor: true, path: "/api/admin/action", method: "POST", body: { type: "sendMessage", studentId: 1, text: "x" } }, (r) =>
  [401, 503].includes(r.status) ? null : `got ${r.status}`,
);
await expectJson("student: marking a message read needs sign-in", { visitor: true, path: "/api/me", method: "POST", body: { action: "read", id: 1 } }, (r) =>
  [401, 503].includes(r.status) ? null : `got ${r.status}`,
);
await expectJson("report: unknown question", { path: "/api/report", method: "POST", body: { kind: "bank", ref: "9.9:001", text: "xato" } }, (r) =>
  r.status === 400 ? null : `got ${r.status}`,
);
await expectJson("report: needs a message", { path: "/api/report", method: "POST", body: { kind: "bank", ref: "2.6:001", text: "x" } }, (r) =>
  r.status === 400 ? null : `got ${r.status}`,
);
await expectJson("teacher: status", { path: "/api/teacher" }, (r, d) =>
  r.ok && typeof d?.required === "boolean" ? null : `got ${r.status}`,
);
await expectPage("/keldim", 200, "Davomat");
await expectPage("/sertifikat", 200, "Sertifikatni tekshirish");
for (const [label, path, body] of [
  ["live: join needs sign-in", "/api/live/join", { code: "123456" }],
  ["live: answer needs sign-in", "/api/live/answer", { id: "0123456789abcdef", qi: 0, choice: 0 }],
  ["attend: needs sign-in", "/api/attend", { code: "123456" }],
  ["ask: needs sign-in", "/api/my/ask", { body: "Savol" }],
  ["admin: class tools need sign-in", "/api/admin/class", { type: "liveCreate", topic: "slope" }],
]) {
  await expectJson(label, { path, method: "POST", body, visitor: true }, (r) => ([401, 503].includes(r.status) ? null : `got ${r.status}`));
}
await expectJson("live: state needs sign-in", { visitor: true, path: "/api/live/state?id=0123456789abcdef" }, (r) => ([401, 503].includes(r.status) ? null : `got ${r.status}`));
await expectJson("certificate: needs sign-in", { visitor: true, path: "/api/my/certificate" }, (r) => ([401, 503].includes(r.status) ? null : `got ${r.status}`));
await expectJson("cert: bad code", { path: "/api/cert?c=abc" }, (r) => ([400, 503].includes(r.status) ? null : `got ${r.status}`));
await expectJson("cert: unknown code", { path: "/api/cert?c=AAAAAAAAAA" }, (r) => ([404, 503].includes(r.status) ? null : `got ${r.status}`));

// "Close everything" (lib/test-lock.ts, on by default): a signed-in student reads lessons but takes no test.
const act = (body) =>
  fetch(base + "/api/admin/action", { method: "POST", headers: { "Content-Type": "application/json", ...asTeacher }, body: JSON.stringify(body) }).then((r) => r.json());
const klass = await act({ type: "createClass", name: "Smoke sinf" });
const login = await fetch(base + "/api/me", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ action: "login", code: klass.code, name: "Smoke Student", pin: "4821" }),
});
const asStudent = { Cookie: (login.headers.get("set-cookie") ?? "").split(";")[0] };
if (!login.ok || !asStudent.Cookie) failures.push(`student sign-in: got ${login.status}`);
else {
  await expectPage("/dars/2.6", 200, "Burchak koeffitsienti", asStudent);
  await expectPage("/test/1", 200, "1-variant", asStudent);
  // «Darsda» on the site: what the Android app used to show on its own screens.
  await expectPage("/darsda", 200, "Darsda", asStudent);
  const teacherClass = (body) =>
    fetch(base + "/api/admin/class", { method: "POST", headers: { "Content-Type": "application/json", ...asTeacher }, body: JSON.stringify(body) }).then((r) => r.json()).catch(() => null);
  const quiz = await teacherClass({ type: "liveCreate", title: "Smoke quiz", count: 2, secs: 30 });
  if (!quiz?.code) failures.push(`class page: teacher could not start a quiz ${JSON.stringify(quiz)}`);
  else {
    await expectJson("class page: student joins the live quiz", { path: "/api/live/join", method: "POST", headers: asStudent, body: { code: quiz.code } }, (r, d) =>
      r.ok && d?.id === quiz.id ? null : `got ${r.status} ${JSON.stringify(d)}`,
    );
    await teacherClass({ type: "liveNext", id: quiz.id });
    await expectJson("class page: student sees the question", { path: `/api/live/state?id=${quiz.id}`, headers: asStudent }, (r, d) =>
      r.ok && d?.state === "q" && Array.isArray(d?.q?.o) && d.q.o.length > 1 && d?.reveal === undefined ? null : `got ${r.status} ${JSON.stringify(d)}`,
    );
    await expectJson("class page: student answers", { path: "/api/live/answer", method: "POST", headers: asStudent, body: { id: quiz.id, qi: 0, choice: 0 } }, (r, d) =>
      r.ok && d?.ok ? null : `got ${r.status} ${JSON.stringify(d)}`,
    );
    await teacherClass({ type: "liveEnd", id: quiz.id });
  }
  const lesson = await teacherClass({ type: "attStart", title: "Smoke dars" });
  if (!lesson?.code) failures.push(`class page: teacher could not start attendance ${JSON.stringify(lesson)}`);
  else {
    await expectJson("class page: attendance with the QR code", { path: "/api/attend", method: "POST", headers: asStudent, body: { code: lesson.code, lesson: lesson.id, how: "qr" } }, (r, d) =>
      r.ok && d?.ok ? null : `got ${r.status} ${JSON.stringify(d)}`,
    );
    await expectJson("class page: attendance history", { path: "/api/my/attendance", headers: asStudent }, (r, d) =>
      r.ok && Array.isArray(d?.items) && d.items.length === 1 ? null : `got ${r.status} ${JSON.stringify(d)}`,
    );
  }
  await expectJson("class page: question to the teacher", { path: "/api/my/ask", method: "POST", headers: asStudent, body: { body: "Smoke savol" } }, (r, d) =>
    r.ok && d?.ok ? null : `got ${r.status} ${JSON.stringify(d)}`,
  );
  await expectJson("class page: class rating", { path: "/api/app/board", headers: asStudent }, (r, d) =>
    r.ok && Array.isArray(d?.items) && d.items.some((row) => row.me) ? null : `got ${r.status} ${JSON.stringify(d)}`,
  );
  await expectJson("class page: certificate progress", { path: "/api/my/certificate", headers: asStudent }, (r, d) =>
    r.ok && d?.ready === false && d?.total > 0 ? null : `got ${r.status} ${JSON.stringify(d)}`,
  );
  const today = new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);
  await expectJson("class page: minutes on the site reach the teacher", { path: "/api/app/time", method: "POST", headers: asStudent, body: { days: [{ day: today, sec: 120 }], goal: 0 } }, (r, d) =>
    r.ok && d?.today >= 120 ? null : `got ${r.status} ${JSON.stringify(d)}`,
  );
  await expectJson("hold: student sees it in /api/me", { path: "/api/me", headers: asStudent }, (r, d) =>
    r.ok && d?.testLock?.hold === true && Array.isArray(d?.assignments) && d.assignments.length === 0 ? null : `got ${r.status} ${JSON.stringify(d?.testLock)}`,
  );
  for (const [label, path, body] of [
    ["mini-test", "/api/check", { mini: true, answers: {} }],
    ["diagnostic", "/api/diagnostic", { form: 1, answers: {} }],
    ["placement", "/api/placement", { answers: {} }],
    ["full test", "/api/exam", { form: 1, step: "route", m1: {} }],
  ]) {
    await expectJson(`hold: student refused ${label}`, { path, method: "POST", headers: asStudent, body }, (r, d) =>
      r.status === 403 && d?.hold === true && /faqat o'qituvchi ruxsat bersagina/.test(d?.message ?? "") ? null : `got ${r.status} ${JSON.stringify(d)}`,
    );
  }
  await expectJson("hold: lesson questions still check", { path: "/api/check", method: "POST", headers: asStudent, body: { code: "1.1", id: "001", answer: "1" } }, (r, d) =>
    r.ok && d?.result === "correct" ? null : `got ${r.status}`,
  );
  await expectJson("hold: a student cannot open it", { path: "/api/admin/action", method: "POST", headers: asStudent, body: { type: "setHold", on: false } }, (r) =>
    r.status === 401 ? null : `got ${r.status}`,
  );
  const opened = await act({ type: "setHold", on: false });
  if (!opened.ok) failures.push("teacher could not open the hold");
  await expectJson("hold off: mini-test opens", { path: "/api/check", method: "POST", headers: asStudent, body: { mini: true, answers: {} } }, (r) => (r.ok ? null : `got ${r.status}`));
  await expectJson("hold off: full test follows the assignment lock", { path: "/api/exam", method: "POST", headers: asStudent, body: { form: 1, step: "route", m1: {} } }, (r, d) =>
    r.status === 403 && d?.hold === false ? null : `got ${r.status} ${JSON.stringify(d)}`,
  );
  await act({ type: "setHold", on: true });
  await expectJson("hold on again", { path: "/api/check", method: "POST", headers: asStudent, body: { mini: true, answers: {} } }, (r) => (r.status === 403 ? null : `got ${r.status}`));
}

if (failures.length) {
  console.error(`\n${failures.length} smoke check(s) failed:\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
console.log("\nAll smoke checks passed.");
