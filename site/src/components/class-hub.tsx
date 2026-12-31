"use client";

import { useEn } from "@/components/prefs";
import { T } from "@/components/t";
import { M } from "@/components/text";
import { parseAttendanceQr } from "@/lib/attend-qr";
import { useCallback, useEffect, useRef, useState } from "react";

/*
 * «Darsda» (/darsda): live quiz, attendance, questions to the teacher, the class rating and the course
 * certificate. These used to live only in the Android app; the site now has them, and the app shows the site.
 * Everything goes through the student's own session cookie: /api/live/*, /api/attend, /api/my/*, /api/app/board.
 */

type Json = Record<string, unknown> & { ok?: boolean; error?: string; __status?: number };

async function call(path: string, body?: unknown): Promise<Json> {
  try {
    const response = await fetch(`/api/${path}`, {
      method: body === undefined ? "GET" : "POST",
      cache: "no-store",
      credentials: "same-origin",
      headers: body === undefined ? { Accept: "application/json" } : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = ((await response.json().catch(() => ({}))) ?? {}) as Json;
    json.__status = response.status;
    return json;
  } catch {
    return { __status: 0, error: "Internet aloqasini tekshiring." };
  }
}


function Section({ title, sub, children }: { title: React.ReactNode; sub: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="card space-y-3 p-5">
      <div>
        <h2 className="font-serif text-xl text-heading">{title}</h2>
        <p className="mt-1 text-sm text-ink-muted">{sub}</p>
      </div>
      {children}
    </section>
  );
}

function CodeForm({ onCode, button, busy }: { onCode: (code: string) => void; button: React.ReactNode; busy: boolean }) {
  const [code, setCode] = useState("");
  return (
    <form
      className="flex flex-wrap gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onCode(code.replace(/\D/g, ""));
      }}
    >
      <input
        value={code}
        onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
        inputMode="numeric"
        autoComplete="off"
        maxLength={6}
        placeholder="000000"
        aria-label="6"
        className="field h-11 w-40 text-center text-xl tracking-[0.4em]"
      />
      <button type="submit" className="btn-primary h-11" disabled={busy}>{button}</button>
    </form>
  );
}

type LiveState = {
  ok?: boolean;
  title?: string;
  state?: string;
  qi?: number;
  n?: number;
  players?: number;
  q?: { p: string; c: string; o: string[] };
  left_ms?: number;
  mine?: { choice: number; ok?: boolean; pts?: number } | null;
  reveal?: { a: number; h: string; counts: number[] };
  me?: { rank: number; score: number; right: number } | null;
  top?: { rank: number; name: string; score: number }[];
};

function LiveQuiz() {
  const en = useEn();
  const [id, setId] = useState("");
  const [state, setState] = useState<LiveState | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<{ qi: number; choice: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem("sat-live") ?? "";
    if (/^[a-f0-9]{16}$/.test(saved)) setId(saved);
  }, []);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    const poll = async () => {
      const result = (await call(`live/state?id=${encodeURIComponent(id)}`)) as Json & LiveState;
      if (!alive) return;
      if (result.ok) setState(result);
      else if (result.__status === 404) {
        sessionStorage.removeItem("sat-live");
        setId("");
        setState(null);
        return;
      }
      if (result.state !== "end") timer.current = setTimeout(poll, result.state === "q" ? 1200 : 2000);
    };
    void poll();
    return () => {
      alive = false;
      if (timer.current) clearTimeout(timer.current);
    };
  }, [id]);

  const join = async (code: string) => {
    if (code.length !== 6) return setMessage(en ? "The code has 6 digits." : "Kod 6 ta raqamdan iborat.");
    setBusy(true);
    setMessage("");
    const result = await call("live/join", { code });
    setBusy(false);
    if (!result.ok) return setMessage(result.error ?? (en ? "Could not join." : "Qo'shilib bo'lmadi."));
    sessionStorage.setItem("sat-live", String(result.id));
    setPicked(null);
    setId(String(result.id));
  };

  const answer = async (choice: number) => {
    if (!state || state.qi == null) return;
    setPicked({ qi: state.qi, choice });
    const result = await call("live/answer", { id, qi: state.qi, choice });
    if (!result.ok && result.error) setMessage(result.error);
  };

  const leave = () => {
    sessionStorage.removeItem("sat-live");
    setId("");
    setState(null);
    setMessage("");
  };

  if (!id || !state) {
    return (
      <div className="space-y-2">
        <CodeForm onCode={join} busy={busy} button={<T uz={"Qo'shilish"} en={"Join"} />} />
        {message && <p className="text-sm font-semibold text-bad">{message}</p>}
      </div>
    );
  }

  const head = (
    <div className="flex items-baseline justify-between gap-2">
      <b className="text-heading">{state.title}</b>
      <span className="text-sm text-ink-muted">{state.players ?? 0}{" "}<T uz={"ishtirokchi"} en={"players"} /></span>
    </div>
  );
  const top = state.top?.length ? (
    <ol className="list-decimal space-y-1 pl-6 text-sm">
      {state.top.map((row) => <li key={row.rank}><b>{row.name}</b> — {row.score}</li>)}
    </ol>
  ) : null;

  if (state.state === "lobby") {
    return <div className="space-y-3">{head}<p className="rounded-lg bg-surface-2 p-3"><T uz={"Ustoz boshlashini kuting. Savollar shu yerda chiqadi."} en={"Wait for the teacher to start. The questions appear here."} /></p>{top}</div>;
  }
  if (state.state === "end") {
    return (
      <div className="space-y-3">
        {head}
        <p className="rounded-lg bg-surface-2 p-3 font-semibold text-good">
          <T uz={"Viktorina tugadi."} en={"The quiz is over."} />
          {state.me && <>{" "}<T uz={`Siz ${state.me.rank}-o'rindasiz: ${state.me.score} ball, ${state.me.right} ta to'g'ri.`} en={`You came ${state.me.rank}: ${state.me.score} points, ${state.me.right} right.`} /></>}
        </p>
        {top}
        <button type="button" className="btn h-10" onClick={leave}><T uz={"Boshqa viktorina"} en={"Another quiz"} /></button>
      </div>
    );
  }

  const q = state.q ?? { p: "", c: "", o: [] };
  const mine = state.mine?.choice ?? (picked && picked.qi === state.qi ? picked.choice : -1);
  const reveal = state.state === "reveal" ? state.reveal : undefined;
  return (
    <div className="space-y-3">
      {head}
      <div className="flex justify-between text-sm font-semibold text-ink-muted">
        <span>{(state.qi ?? 0) + 1} / {state.n}</span>
        {state.state === "q" && state.left_ms != null && <span className="tabular-nums text-brand">{Math.max(0, Math.ceil(state.left_ms / 1000))} s</span>}
      </div>
      <p className="text-lg font-semibold text-heading"><M>{q.p}</M></p>
      {q.c && <p className="text-sm text-ink-muted"><M>{q.c}</M></p>}
      <div className="grid gap-2">
        {q.o.map((option, index) => {
          let tone = "border-line";
          if (reveal && index === reveal.a) tone = "border-good bg-good-bg";
          else if (reveal && index === mine) tone = "border-bad bg-bad-bg";
          else if (index === mine) tone = "border-brand bg-brand/10";
          return (
            <button
              key={index}
              type="button"
              disabled={mine >= 0 || Boolean(reveal)}
              onClick={() => void answer(index)}
              className={`min-h-12 rounded-xl border px-4 py-2 text-left font-semibold ${tone}`}
            >
              {String.fromCharCode(65 + index)}) <M>{option}</M>
              {reveal && <span className="ml-1 text-sm text-ink-muted">({reveal.counts[index] ?? 0})</span>}
            </button>
          );
        })}
      </div>
      {reveal ? (
        <div className="space-y-1">
          {state.mine && state.mine.ok != null ? (
            <p className={`font-semibold ${state.mine.ok ? "text-good" : "text-bad"}`}>{state.mine.ok ? <T uz={`✓ To'g'ri! +${state.mine.pts ?? 0} ball`} en={`✓ Right! +${state.mine.pts ?? 0} points`} /> : <T uz={"✗ Noto'g'ri"} en={"✗ Wrong"} />}</p>
          ) : (
            <p className="text-sm text-ink-muted"><T uz={"Bu savolga javob bermadingiz."} en={"You did not answer this question."} /></p>
          )}
          {reveal.h && <p className="text-sm text-ink-muted"><M>{reveal.h}</M></p>}
        </div>
      ) : mine >= 0 ? (
        <p className="text-sm text-ink-muted"><T uz={"Javobingiz yuborildi. Natijani kuting."} en={"Your answer is in. Wait for the result."} /></p>
      ) : null}
      {message && <p className="text-sm font-semibold text-bad">{message}</p>}
    </div>
  );
}

type BarcodeDetectorLike = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
/** Inside the Android app the app's own camera reads the QR code and hands the text to window.__abQr. */
type AppBridge = { AbApp?: { scanQr?: () => void }; __abQr?: ((text: string | null) => void) | null };

function appScanner(): boolean {
  return typeof (window as unknown as AppBridge).AbApp?.scanQr === "function";
}

function Attendance() {
  const en = useEn();
  const [message, setMessage] = useState<{ text: string; good: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<{ at: number | string; title: string }[]>([]);
  const [scanning, setScanning] = useState(false);
  const [canScan, setCanScan] = useState(false);
  const video = useRef<HTMLVideoElement | null>(null);
  const stop = useRef<(() => void) | null>(null);

  const load = useCallback(async () => {
    const result = await call("my/attendance");
    if (result.ok && Array.isArray(result.items)) setHistory(result.items as { at: number; title: string }[]);
  }, []);
  useEffect(() => {
    void load();
    setCanScan(appScanner() || ("BarcodeDetector" in window && Boolean(navigator.mediaDevices?.getUserMedia)));
    return () => stop.current?.();
  }, [load]);

  const send = async (code: string, lesson: string, how: string) => {
    if (code.length !== 6) return setMessage({ text: en ? "The code has 6 digits." : "Kod 6 ta raqam bo'lishi kerak.", good: false });
    setBusy(true);
    const result = await call("attend", { code, lesson, how });
    setBusy(false);
    if (!result.ok) return setMessage({ text: result.error ?? (en ? "Could not mark it." : "Belgilab bo'lmadi."), good: false });
    const title = String(result.title ?? "Dars");
    setMessage({ text: result.already ? (en ? `✓ You are already marked for «${title}».` : `✓ Siz «${title}» darsida allaqachon belgilangansiz.`) : (en ? `✓ Marked: «${title}».` : `✓ Belgilandi: «${title}».`), good: true });
    void load();
  };

  const scan = async () => {
    if (scanning) {
      stop.current?.();
      return;
    }
    if (appScanner()) {
      const bridge = window as unknown as AppBridge;
      bridge.__abQr = (text) => {
        bridge.__abQr = null;
        if (text == null) return;
        const hit = parseAttendanceQr(text);
        if (hit) void send(hit.code, hit.lesson, "qr");
        else setMessage({ text: en ? "This is not an attendance QR code. Type the code." : "Bu davomat QR kodi emas. Kodni yozing.", good: false });
      };
      bridge.AbApp?.scanQr?.();
      return;
    }
    try {
      const Detector = (window as unknown as { BarcodeDetector: new (options: { formats: string[] }) => BarcodeDetectorLike }).BarcodeDetector;
      const detector = new Detector({ formats: ["qr_code"] });
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      let alive = true;
      setScanning(true);
      stop.current = () => {
        alive = false;
        stream.getTracks().forEach((track) => track.stop());
        setScanning(false);
        stop.current = null;
      };
      requestAnimationFrame(() => {
        if (!video.current) return;
        video.current.srcObject = stream;
        void video.current.play().catch(() => undefined);
      });
      const tick = async () => {
        if (!alive || !video.current) return;
        try {
          const codes = await detector.detect(video.current);
          const hit = codes[0] ? parseAttendanceQr(codes[0].rawValue) : null;
          if (hit && alive) {
            stop.current?.();
            await send(hit.code, hit.lesson, "qr");
            return;
          }
        } catch {
          /* the camera is still starting */
        }
        setTimeout(() => void tick(), 350);
      };
      setTimeout(() => void tick(), 500);
    } catch {
      setMessage({ text: en ? "The camera could not be opened. Type the code." : "Kamerani ochib bo'lmadi. Kodni yozing.", good: false });
    }
  };

  return (
    <div className="space-y-3">
      <CodeForm onCode={(code) => void send(code, "", "code")} busy={busy} button={<T uz={"Belgilash"} en={"Mark"} />} />
      {canScan && (
        <button type="button" className="btn h-10" onClick={() => void scan()}>
          {scanning ? <T uz={"Skanerlashni to'xtatish"} en={"Stop scanning"} /> : <T uz={"📷 QR skanerlash"} en={"📷 Scan the QR code"} />}
        </button>
      )}
      {scanning && <video ref={video} playsInline muted className="w-full max-w-sm rounded-xl bg-black" />}
      {message && <p className={`text-sm font-semibold ${message.good ? "text-good" : "text-bad"}`}>{message.text}</p>}
      {history.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-ink-muted"><T uz={"Davomat tarixi"} en={"Attendance history"} />{" "}({history.length})</summary>
          <ul className="mt-2 space-y-1">
            {history.slice(0, 30).map((row, index) => (
              <li key={index} className="border-t border-line pt-1">{formatWhen(row.at)} — {row.title || "Dars"}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function formatWhen(at: number | string): string {
  const ms = typeof at === "number" ? at : Date.parse(String(at));
  if (!Number.isFinite(ms)) return String(at);
  const d = new Date(ms + 5 * 3_600_000).toISOString();
  return `${d.slice(8, 10)}.${d.slice(5, 7)} ${d.slice(11, 16)}`;
}

type Question = { id: number; body: string; answer: string | null; seen?: number; test_name?: string };

function AskTeacher() {
  const en = useEn();
  const [items, setItems] = useState<Question[]>([]);
  const [text, setText] = useState("");
  const [message, setMessage] = useState<{ text: string; good: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const result = await call("my/ask");
    if (!result.ok || !Array.isArray(result.items)) return;
    const list = result.items as Question[];
    setItems(list);
    if (list.some((row) => row.answer && !row.seen)) void call("my/ask", { seen: true });
  }, []);
  useEffect(() => void load(), [load]);

  const send = async () => {
    if (text.trim().length < 3) return setMessage({ text: en ? "Write your question." : "Savolingizni yozing.", good: false });
    setBusy(true);
    const result = await call("my/ask", { body: text.trim() });
    setBusy(false);
    if (!result.ok) return setMessage({ text: result.error ?? (en ? "Could not send it." : "Yuborib bo'lmadi."), good: false });
    setText("");
    setMessage({ text: en ? "✓ Sent. The answer will appear here." : "✓ Yuborildi. Javob shu yerda chiqadi.", good: true });
    void load();
  };

  return (
    <div className="space-y-3">
      <textarea value={text} onChange={(event) => setText(event.target.value)} rows={3} maxLength={1000} className="field w-full p-3" placeholder={en ? "Your question…" : "Savolingiz…"} />
      <button type="button" className="btn-primary h-10" disabled={busy} onClick={() => void send()}><T uz={"Yuborish"} en={"Send"} /></button>
      {message && <p className={`text-sm font-semibold ${message.good ? "text-good" : "text-bad"}`}>{message.text}</p>}
      {items.length > 0 && (
        <ul className="space-y-2 text-sm">
          {items.map((row) => (
            <li key={row.id} className="border-t border-line pt-2">
              <p>{row.body}</p>
              {row.answer ? <p className="mt-1 rounded-lg bg-good-bg p-2">✉️ {row.answer}</p> : <p className="text-ink-muted"><T uz={"Javob kutilmoqda"} en={"Waiting for an answer"} /></p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type BoardRow = { name: string; questions: number; minutes: number; me: boolean };

function ClassRating() {
  const [rows, setRows] = useState<BoardRow[] | null>(null);
  const [className, setClassName] = useState("");
  useEffect(() => {
    void call("app/board").then((result) => {
      if (result.ok && Array.isArray(result.items)) {
        setRows(result.items as BoardRow[]);
        setClassName(String(result.className ?? ""));
      } else setRows([]);
    });
  }, []);
  if (rows == null) return <p className="text-sm text-ink-muted"><T uz={"Yuklanmoqda…"} en={"Loading…"} /></p>;
  if (!rows.length) return <p className="text-sm text-ink-muted"><T uz={"Bu hafta hali hech kim mashq qilmadi."} en={"Nobody has practised this week yet."} /></p>;
  return (
    <div className="space-y-2">
      {className && <p className="text-sm text-ink-muted">{className}</p>}
      <ol className="space-y-1 text-sm">
        {rows.slice(0, 20).map((row, index) => (
          <li key={index} className={`flex justify-between gap-2 rounded-lg px-3 py-1.5 ${row.me ? "bg-brand/10 font-semibold" : ""}`}>
            <span>{index + 1}. {row.name}</span>
            <span className="tabular-nums text-ink-muted">{row.questions}{" "}<T uz={"savol"} en={"questions"} /> · {row.minutes}{" "}<T uz={"daq"} en={"min"} /></span>
          </li>
        ))}
      </ol>
    </div>
  );
}

type CertResult = { ok?: boolean; ready?: boolean; done?: number; total?: number; code?: string; date?: string; error?: string };

function Certificate() {
  const [result, setResult] = useState<CertResult | null>(null);
  useEffect(() => {
    void call("my/certificate").then((value) => setResult(value as CertResult));
  }, []);
  if (!result) return <p className="text-sm text-ink-muted"><T uz={"Yuklanmoqda…"} en={"Loading…"} /></p>;
  if (result.ready && result.code) {
    return (
      <p className="font-semibold text-good">
        <T uz={"🎓 Sertifikat tayyor. Tekshirish kodi:"} en={"🎓 Your certificate is ready. Check code:"} />{" "}<b className="tracking-widest">{result.code}</b>{" · "}
        <a className="underline" href={`/sertifikat?c=${result.code}`}><T uz={"Sertifikatni ochish"} en={"Open the certificate"} /></a>
      </p>
    );
  }
  if (result.total) {
    return (
      <p className="text-sm">
        <b>{result.done ?? 0} / {result.total}</b>{" "}<T uz={"dars o'qilgan. Darslar bo'limida har darsni o'qib, oxirida «O'qidim»ni bosing."} en={"lessons read. Read every lesson and press «I read it» at the end."} />
      </p>
    );
  }
  return <p className="text-sm text-ink-muted">{result.error ?? ""}</p>;
}

export function ClassHub() {
  return (
    <div className="mt-5 space-y-5">
      <Section title={<T uz={"⚡ Jonli viktorina"} en={"⚡ Live quiz"} />} sub={<T uz={"Ustoz ekranidagi 6 xonali kod bilan qo'shiling va SAT savollariga hamma bilan bir vaqtda javob bering."} en={"Join with the 6-digit code on the teacher's screen and answer together with the class."} />}>
        <LiveQuiz />
      </Section>
      <Section title={<T uz={"✅ Keldim"} en={"✅ I'm here"} />} sub={<T uz={"Davomat: ustoz ekranidagi QR kodni skanerlang yoki uning ostidagi 6 raqamni yozing."} en={"Attendance: scan the QR code on the teacher's screen or type the 6 digits under it."} />}>
        <Attendance />
      </Section>
      <Section title={<T uz={"❓ Ustozga savol"} en={"❓ Ask the teacher"} />} sub={<T uz={"Tushunmagan masalangizni yozing. Javob shu yerga keladi."} en={"Write what you did not understand. The answer comes here."} />}>
        <AskTeacher />
      </Section>
      <Section title={<T uz={"🏆 Sinf reytingi"} en={"🏆 Class rating"} />} sub={<T uz={"Shu hafta (dushanbadan) yechilgan savollar va o'qilgan daqiqalar."} en={"Questions answered and minutes studied this week, from Monday."} />}>
        <ClassRating />
      </Section>
      <Section title={<T uz={"🎓 Kurs sertifikati"} en={"🎓 Course certificate"} />} sub={<T uz={"Hamma darslarni «O'qidim» deb belgilasangiz, ismingiz yozilgan sertifikat olasiz."} en={"Mark every lesson as read to get a certificate with your name."} />}>
        <Certificate />
      </Section>
    </div>
  );
}
