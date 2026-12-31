"use client";
import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import { CheckCircle2, HelpCircle, Maximize2, Play, QrCode, Trash2, X, Zap } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Admin «Sinf» tab: live quiz on the projector, QR attendance, and students' questions.
 * Students take part from the Android app (2.1 and newer).
 */

type Option = { value: string; label: string };
type ClassOption = { id: number; name: string };
type LiveItem = { id: string; code: string; title: string; state: string; created_at: number; players: number };
type AttItem = { id: string; title: string; class_id: number | null; created_at: number; ended_at: number | null; n: number };
type QuestionItem = { id: number; ref: string | null; qtext: string | null; body: string; created_at: number; answer: string | null; name: string; class_name: string };
type Lists = { live: LiveItem[]; att: AttItem[]; questions: QuestionItem[] };
type LiveView = {
  ok: boolean; id: string; code: string; title: string; state: string; qi: number; n: number; secs: number; players: number;
  top: { rank: number; name: string; score: number; right: number }[];
  q?: { p: string; c: string; o: string[]; a: number; h: string }; left_ms?: number; counts?: number[]; answered?: number;
};
type AttView = {
  ok: boolean; id: string; title: string; class_id: number | null; ended_at: number | null; code?: string; left_ms?: number; qr?: string;
  marks: { student_id: number; name: string; at: number; how: string }[]; missing: { student_id: number; name: string }[];
};
type QrLib = (type: number, level: string) => { addData: (s: string) => void; make: () => void; createSvgTag: (o: { cellSize: number; margin: number; scalable: boolean }) => string };

const COLORS = ["#E2574C", "#2E86DE", "#D99A0E", "#27AE60", "#8E44AD", "#16A085"];
const STATE_EN: Record<string, string> = { lobby: "waiting", q: "question", reveal: "answer shown", end: "finished" };
const STATE: Record<string, string> = { lobby: "kutish", q: "savol", reveal: "javob ochilgan", end: "tugagan" };

async function call<T>(url: string, body?: unknown): Promise<{ ok: boolean; status: number; data: T }> {
  const response = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  return { ok: response.ok, status: response.status, data: (await response.json().catch(() => ({}))) as T };
}

function when(ms: number) {
  const d = new Date(ms + 5 * 3_600_000).toISOString();
  return `${d.slice(8, 10)}.${d.slice(5, 7)} ${d.slice(11, 16)}`;
}

function useQr() {
  const [lib, setLib] = useState<QrLib | null>(null);
  useEffect(() => {
    const w = window as unknown as { qrcode?: QrLib };
    if (w.qrcode) return setLib(() => w.qrcode as QrLib);
    const s = document.createElement("script");
    s.src = "/qrcode.js";
    s.onload = () => setLib(() => (window as unknown as { qrcode: QrLib }).qrcode);
    document.head.appendChild(s);
  }, []);
  return lib;
}

function Board({ top }: { top: LiveView["top"] }) {
  if (!top.length) return <p className="opacity-70"><T uz={"Hali ball yo'q."} en={"No scores yet."} /></p>;
  return (
    <ol className="ml-6 list-decimal text-xl leading-9">
      {top.map((row) => (
        <li key={row.rank}>
          <b>{row.name}</b> — {row.score}{" "}<T uz={"ball"} en={"points"} />{" "}<span className="opacity-60">({row.right}{" "}<T uz={"to'g'ri)"} en={"correct)"} /></span>
        </li>
      ))}
    </ol>
  );
}

function Show({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    // No margin: the tab's list spacing would leave a strip of the page showing under the projector view.
    <div ref={ref} className="fixed inset-0 z-50 m-0! flex flex-col overflow-auto bg-[#0F1B14] p-6 text-white sm:p-8">
      <div className="flex items-center gap-3">
        <b className="flex-1 text-2xl">{title}</b>
        <button type="button" className="btn h-9 border-white/30 bg-transparent text-white" onClick={() => void ref.current?.requestFullscreen?.().catch(() => undefined)}>
          <Maximize2 className="size-4" aria-hidden />{" "}<T uz={"To'liq ekran"} en={"Full screen"} />
        </button>
        <button type="button" className="btn h-9 border-white/30 bg-transparent text-white" onClick={onClose}>
          <X className="size-4" aria-hidden />{" "}<T uz={"Yopish"} en={"Close"} />
        </button>
      </div>
      <div className="flex flex-1 flex-col justify-center">{children}</div>
    </div>
  );
}

function LiveShow({ id, onClose }: { id: string; onClose: () => void }) {
  const en = useEn();
  const [view, setView] = useState<LiveView | null>(null);
  const [busy, setBusy] = useState(false);
  const step = useCallback(async (type: string) => {
    setBusy(true);
    const result = await call<LiveView>("/api/admin/class", { type, id });
    setBusy(false);
    if (result.ok) setView(result.data);
  }, [id]);
  useEffect(() => {
    let stop = false;
    let timer = 0;
    const poll = async () => {
      const result = await call<LiveView>(`/api/admin/class?live=${id}`);
      if (stop) return;
      if (result.ok) {
        setView(result.data);
        if (result.data.state === "q" && (result.data.left_ms ?? 1) <= 0) await call("/api/admin/class", { type: "liveReveal", id });
      }
      timer = window.setTimeout(poll, result.data?.state === "q" ? 1000 : 2000);
    };
    void poll();
    return () => {
      stop = true;
      window.clearTimeout(timer);
    };
  }, [id]);
  if (!view) return <Show title="⚡ Viktorina" onClose={onClose}><p><T uz={"Yuklanmoqda…"} en={"Loading…"} /></p></Show>;
  const big = (type: string, label: string) => (
    <button type="button" disabled={busy} className="btn-primary h-14 px-7 text-xl" onClick={() => void step(type)}>{label}</button>
  );
  const title = `⚡ ${view.title}${view.state === "q" || view.state === "reveal" ? ` · ${view.qi + 1}/${view.n}` : ""}`;
  return (
    <Show title={title} onClose={onClose}>
      {view.state === "lobby" && (
        <div className="text-center">
          <p className="text-2xl opacity-80"><T uz={"Ilovada: Profil → Darsda → Jonli viktorina"} en={"In the app: Profile → In class → Live quiz"} /></p>
          <p className="my-3 text-[110px] font-extrabold tracking-[14px]">{view.code}</p>
          <p className="text-2xl"><T uz={"Qo'shildi:"} en={"Joined:"} />{" "}<b>{view.players}</b>{" "}<T uz={"o'quvchi"} en={"students"} /></p>
          <div className="mt-7">{big("liveNext", (en ? "▶ First question" : "▶ Birinchi savol"))}</div>
        </div>
      )}
      {(view.state === "q" || view.state === "reveal") && view.q && (
        <div>
          {view.q.c && <p className="mb-2 text-xl opacity-75">{view.q.c}</p>}
          <p className="mb-5 text-3xl font-bold leading-snug">{view.q.p}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {view.q.o.map((option, i) => {
              const reveal = view.state === "reveal";
              const max = Math.max(1, ...(view.counts ?? [0]));
              return (
                <div key={i} className="rounded-2xl p-4 text-2xl font-bold" style={{ background: COLORS[i % 6], opacity: reveal && i !== view.q?.a ? 0.35 : 1 }}>
                  {String.fromCharCode(65 + i)}) {option} {reveal && i === view.q?.a ? "✓" : ""}
                  {reveal && (
                    <>
                      <div className="mt-2 h-2.5 rounded bg-white/35"><div className="h-2.5 rounded bg-white" style={{ width: `${Math.round(((view.counts?.[i] ?? 0) / max) * 100)}%` }} /></div>
                      <p className="mt-1 text-base">{view.counts?.[i] ?? 0}{" "}<T uz={"ta"} en={"of"} /></p>
                    </>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-5 text-2xl">
            {view.state === "q" && <b className="min-w-20 text-5xl">{Math.ceil((view.left_ms ?? 0) / 1000)}</b>}
            <span><T uz={"Javob berdi:"} en={"Answered:"} />{" "}<b>{view.answered ?? 0}</b> / {view.players}</span>
            <span className="flex-1" />
            {view.state === "q" ? big("liveReveal", (en ? "Show answer" : "Javobni ochish")) : big("liveNext", view.qi + 1 >= view.n ? "🏁 Yakunlash" : (en ? "▶ Next question" : "▶ Keyingi savol"))}
          </div>
          {view.state === "reveal" && view.q.h && <p className="mt-4 rounded-xl bg-white/10 px-4 py-3 text-xl">💡 {view.q.h}</p>}
          {view.state === "reveal" && <div className="mt-4"><b className="text-2xl"><T uz={"Eng yaxshilar"} en={"Top players"} /></b><Board top={view.top.slice(0, 5)} /></div>}
        </div>
      )}
      {view.state === "end" && (
        <div className="text-center">
          <p className="text-4xl font-extrabold"><T uz={"🏁 Viktorina tugadi"} en={"🏁 Quiz over"} /></p>
          <div className="mt-3 inline-block text-left"><Board top={view.top} /></div>
        </div>
      )}
      {view.state !== "end" && (
        <div className="mt-5 text-right">
          <button type="button" className="btn h-9 border-white/30 bg-transparent text-white" onClick={() => void step("liveEnd")}><T uz={"Viktorinani to'xtatish"} en={"Stop the quiz"} /></button>
        </div>
      )}
    </Show>
  );
}

function AttShow({ id, onClose }: { id: string; onClose: () => void }) {
  const en = useEn();
  const qr = useQr();
  const [view, setView] = useState<AttView | null>(null);
  const act = useCallback(async (type: string, studentId?: number) => {
    const result = await call<AttView>("/api/admin/class", { type, id, studentId });
    if (result.ok) setView(result.data);
  }, [id]);
  useEffect(() => {
    let stop = false;
    let timer = 0;
    const poll = async () => {
      const result = await call<AttView>(`/api/admin/class?att=${id}`);
      if (stop) return;
      if (result.ok) setView(result.data);
      timer = window.setTimeout(poll, result.data?.ended_at ? 15000 : Math.min(3000, Math.max(400, (result.data?.left_ms ?? 3000) + 150)));
    };
    void poll();
    return () => {
      stop = true;
      window.clearTimeout(timer);
    };
  }, [id]);
  if (!view) return <Show title="✅ Davomat" onClose={onClose}><p><T uz={"Yuklanmoqda…"} en={"Loading…"} /></p></Show>;
  let svg = "";
  if (qr && view.qr) {
    const code = qr(0, "M");
    code.addData(view.qr);
    code.make();
    svg = code.createSvgTag({ cellSize: 9, margin: 2, scalable: false });
  }
  return (
    <Show title={(en ? `✅ ${view.title} · ${view.marks.length} attended` : `✅ ${view.title} · ${view.marks.length} kishi keldi`)} onClose={onClose}>
      <div className="flex flex-wrap items-start gap-9">
        <div className="min-w-80 flex-1 text-center">
          {view.code ? (
            <>
              <div className="inline-block rounded-2xl bg-white p-4" dangerouslySetInnerHTML={{ __html: svg }} />
              <p className="mt-2 text-6xl font-extrabold tracking-[10px]">{view.code}</p>
              <p className="text-lg opacity-75"><T uz={"Ilovada: «Keldim» → skanerlang yoki kodni yozing. Kod"} en={"In the app: “I'm here” → scan or type the code. The code changes in"} />{" "}{Math.ceil((view.left_ms ?? 0) / 1000)}{" "}<T uz={"soniyadan keyin almashadi."} en={"seconds."} /></p>
              <button type="button" className="btn mt-3 h-9 border-white/30 bg-transparent text-white" onClick={() => void act("attEnd")}><T uz={"Davomatni yopish"} en={"Close attendance"} /></button>
            </>
          ) : (
            <p className="text-2xl"><T uz={"Davomat yopilgan."} en={"Attendance is closed."} /></p>
          )}
        </div>
        <div className="max-h-[75vh] min-w-72 flex-1 overflow-auto">
          <b className="text-xl"><T uz={"Keldi ("} en={"Present ("} />{view.marks.length})</b>
          {view.marks.map((m) => (
            <div key={m.student_id} className="flex items-center gap-2 py-0.5 text-lg">
              <span className="flex-1">✓ {m.name}</span>
              <span className="opacity-60">{when(m.at).slice(6)}{m.how === "teacher" ? <T uz={" · qo'lda"} en={" · by hand"} /> : ""}</span>
              <button type="button" className="px-1 opacity-70 hover:opacity-100" title={(en ? "Remove" : "Olib tashlash")} onClick={() => void act("attRemove", m.student_id)}>✕</button>
            </div>
          ))}
          {view.missing.length > 0 && <b className="mt-3 block text-lg"><T uz={"Kelmadi ("} en={"Absent ("} />{view.missing.length})</b>}
          {view.missing.map((m) => (
            <div key={m.student_id} className="flex items-center gap-2 py-0.5 text-base opacity-80">
              <span className="flex-1">○ {m.name}</span>
              <button type="button" className="rounded border border-white/30 px-2" onClick={() => void act("attMark", m.student_id)}><T uz={"Keldi deb belgilash"} en={"Mark as present"} /></button>
            </div>
          ))}
        </div>
      </div>
    </Show>
  );
}

export function ClassTab({ topics, classes }: { topics: Option[]; classes: ClassOption[] }) {
  const en = useEn();
  const [lists, setLists] = useState<Lists | null>(null);
  const [all, setAll] = useState(false);
  const [live, setLive] = useState("");
  const [att, setAtt] = useState("");
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(10);
  const [secs, setSecs] = useState(60);
  const [liveClass, setLiveClass] = useState("");
  const [attClass, setAttClass] = useState("");
  const [attTitle, setAttTitle] = useState("");
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    const result = await call<Lists>(`/api/admin/class${all ? "?all=1" : ""}`);
    if (result.ok) setLists(result.data);
  }, [all]);
  useEffect(() => {
    void load();
  }, [load]);

  const classId = (value: string) => (value ? Number(value) : null);
  const className = (id: number | null) => classes.find((c) => c.id === id)?.name ?? (en ? "all classes" : "hamma sinflar");

  return (
    <div className="space-y-5">
      {live && <LiveShow id={live} onClose={() => { setLive(""); void load(); }} />}
      {att && <AttShow id={att} onClose={() => { setAtt(""); void load(); }} />}
      {note && <p role="status" className="rounded-lg border border-line bg-surface px-3 py-2 text-sm">{note}</p>}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card space-y-3 p-4">
          <h3 className="flex items-center gap-2 font-semibold text-heading"><Zap className="size-4" aria-hidden />{" "}<T uz={"Jonli viktorina"} en={"Live quiz"} /></h3>
          <p className="text-sm text-ink-muted"><T uz={"SAT savollari ekranga chiqadi, o'quvchilar ilovada 6 xonali kod bilan qo'shilib bir vaqtda javob beradi. Tez va to'g'ri javob ko'proq ball oladi."} en={"SAT questions appear on the screen and students join in the app with a 6-digit code and answer at the same time. Fast correct answers score more."} /></p>
          <label className="flex flex-col gap-1 text-sm"><span className="font-semibold text-heading"><T uz={"Mavzu"} en={"Topic"} /></span>
            <select className="field h-10" value={topic} onChange={(e) => setTopic(e.target.value)}>
              <option value="">{en ? "All topics mixed" : "Hamma mavzular aralash"}</option>
              {topics.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            <label className="flex flex-col gap-1 text-sm"><span className="font-semibold text-heading"><T uz={"Savollar"} en={"Questions"} /></span>
              <input type="number" min={1} max={40} value={count} onChange={(e) => setCount(Number(e.target.value))} className="field h-10 w-24" /></label>
            <label className="flex flex-col gap-1 text-sm"><span className="font-semibold text-heading"><T uz={"Har biriga (soniya)"} en={"Per question (seconds)"} /></span>
              <input type="number" min={10} max={180} value={secs} onChange={(e) => setSecs(Number(e.target.value))} className="field h-10 w-28" /></label>
            <label className="flex flex-col gap-1 text-sm"><span className="font-semibold text-heading"><T uz={"Sinf"} en={"Class"} /></span>
              <select className="field h-10" value={liveClass} onChange={(e) => setLiveClass(e.target.value)}>
                <option value="">{en ? "All classes" : "Hamma sinflar"}</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></label>
          </div>
          <button type="button" className="btn-primary h-10" onClick={async () => {
            const result = await call<{ id: string; n: number; error?: string }>("/api/admin/class", { type: "liveCreate", topic, count, secs, classId: classId(liveClass), title: topics.find((t) => t.value === topic)?.label ?? (en ? "SAT mixed" : "SAT aralash") });
            if (!result.ok) return setNote((en ? "No questions found for this topic." : "Bu mavzuda savol topilmadi."));
            setNote((en ? `${result.data.n} questions ready.` : `${result.data.n} ta savol tayyor.`));
            setLive(result.data.id);
          }}><Play className="size-4" aria-hidden />{" "}<T uz={"Viktorinani boshlash"} en={"Start the quiz"} /></button>
          <ul className="space-y-1 text-sm">
            {(lists?.live ?? []).slice(0, 6).map((row) => (
              <li key={row.id}><button type="button" className="w-full rounded-md px-2 py-1 text-left hover:bg-hover" onClick={() => setLive(row.id)}>
                <b>{row.title}</b>{" "}<T uz={"· kod"} en={"· code"} />{" "}{row.code} · {row.players}{" "}<T uz={"o'quvchi ·"} en={"students ·"} />{" "}{(en ? STATE_EN : STATE)[row.state] ?? row.state} · {when(row.created_at)}
              </button></li>
            ))}
          </ul>
        </section>
        <section className="card space-y-3 p-4">
          <h3 className="flex items-center gap-2 font-semibold text-heading"><QrCode className="size-4" aria-hidden />{" "}<T uz={"Davomat (QR)"} en={"Attendance (QR)"} /></h3>
          <p className="text-sm text-ink-muted"><T uz={"Dars boshida QR kodni ekranga chiqaring. O'quvchi ilovada «Keldim»ni bosib skanerlaydi yoki 6 raqamni yozadi. Kod har 20 soniyada almashadi."} en={"Put the QR code on the screen at the start of the lesson. Students tap “I'm here” in the app and scan it or type the 6 digits. The code changes every 20 seconds."} /></p>
          <div className="flex flex-wrap gap-2">
            <label className="flex flex-col gap-1 text-sm"><span className="font-semibold text-heading"><T uz={"Sinf"} en={"Class"} /></span>
              <select className="field h-10" value={attClass} onChange={(e) => setAttClass(e.target.value)}>
                <option value="">{en ? "All classes" : "Hamma sinflar"}</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></label>
            <label className="flex flex-1 flex-col gap-1 text-sm"><span className="font-semibold text-heading"><T uz={"Dars nomi"} en={"Lesson name"} /></span>
              <input value={attTitle} onChange={(e) => setAttTitle(e.target.value)} maxLength={80} placeholder={(en ? "For example: lesson on 22 December" : "Masalan: 22-dekabr darsi")} className="field h-10" /></label>
          </div>
          <button type="button" className="btn-primary h-10" onClick={async () => {
            const result = await call<AttView>("/api/admin/class", { type: "attStart", classId: classId(attClass), title: attTitle });
            if (result.ok) setAtt(result.data.id);
          }}><CheckCircle2 className="size-4" aria-hidden />{" "}<T uz={"Davomatni boshlash"} en={"Start attendance"} /></button>
          <ul className="space-y-1 text-sm">
            {(lists?.att ?? []).slice(0, 8).map((row) => (
              <li key={row.id}><button type="button" className="w-full rounded-md px-2 py-1 text-left hover:bg-hover" onClick={() => setAtt(row.id)}>
                <b>{row.title}</b> · {className(row.class_id)} · {row.n}{" "}<T uz={"kishi ·"} en={"people ·"} />{" "}{row.ended_at ? "yopilgan" : "ochiq"} · {when(row.created_at)}
              </button></li>
            ))}
          </ul>
        </section>
      </div>
      <section className="card space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="flex flex-1 items-center gap-2 font-semibold text-heading"><HelpCircle className="size-4" aria-hidden />{" "}<T uz={"O'quvchilar savollari"} en={"Student questions"} /></h3>
          <button type="button" className={`btn h-8 px-3 ${all ? "" : "bg-selected text-on-selected"}`} onClick={() => setAll(false)}><T uz={"Javobsiz"} en={"Unanswered"} /></button>
          <button type="button" className={`btn h-8 px-3 ${all ? "bg-selected text-on-selected" : ""}`} onClick={() => setAll(true)}><T uz={"Hammasi"} en={"All"} /></button>
        </div>
        <p className="text-sm text-ink-muted"><T uz={"O'quvchi ilovadan yozgan savollar. Javobingiz ilovada va saytdagi xabarlarida ko'rinadi."} en={"Questions students sent from the app. Your answer appears in the app and in their messages on the site."} /></p>
        {(lists?.questions ?? []).length === 0 && <p className="text-sm text-ink-muted">{all ? <T uz={"Hali savol yo'q."} en={"No questions yet."} /> : <T uz={"Javobsiz savol yo'q."} en={"No unanswered questions."} />}</p>}
        <ul className="space-y-3">
          {(lists?.questions ?? []).map((q) => (
            <li key={q.id} className="rounded-lg border border-line p-3">
              <p className="text-sm"><b>{q.name}</b> · {q.class_name} <span className="text-ink-muted">· {when(q.created_at)}{q.ref ? ` · ${q.ref}` : ""}</span></p>
              {q.qtext && <p className="mt-1 text-sm text-ink-muted"><T uz={"Savol:"} en={"Question:"} />{" "}{q.qtext}</p>}
              <p className="mt-1 whitespace-pre-line">{q.body}</p>
              {q.answer ? (
                <p className="mt-2 whitespace-pre-line text-good"><b><T uz={"Javobingiz:"} en={"Your answer:"} /></b> {q.answer}</p>
              ) : (
                <form className="mt-2 flex flex-wrap items-end gap-2" onSubmit={async (event) => {
                  event.preventDefault();
                  const answer = (answers[q.id] ?? "").trim();
                  if (!answer) return;
                  const result = await call("/api/admin/class", { type: "answerQuestion", id: q.id, answer });
                  if (result.ok) { setNote((en ? "Answer sent." : "Javob yuborildi.")); void load(); }
                }}>
                  <textarea rows={2} className="field min-w-64 flex-1 py-2" value={answers[q.id] ?? ""} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} placeholder={(en ? "Your answer" : "Javobingiz")} />
                  <button type="submit" className="btn-primary h-10"><T uz={"Javob berish"} en={"Reply"} /></button>
                  <button type="button" className="btn h-10 px-2 text-bad" aria-label={(en ? "Delete" : "O'chirish")} onClick={async () => {
                    if (!window.confirm((en ? "Delete this question?" : "Savol o'chirilsinmi?"))) return;
                    await call("/api/admin/class", { type: "deleteQuestion", id: q.id });
                    void load();
                  }}><Trash2 className="size-3.5" aria-hidden /></button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
