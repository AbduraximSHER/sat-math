"use client";

import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, Clock, Eye, EyeOff, Grid3x3, Strikethrough, TriangleAlert, Undo2, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExamFigure, figureUrl } from "@/components/exam-figure";
import { ExamResults } from "@/components/exam-results";
import { ExamTools } from "@/components/exam-tools";
import { M, Prompt } from "@/components/text";
import { exams, findForm, secondModule, type ExamItem, type Route } from "@/lib/exam";
import { useFocusTime } from "@/lib/chrome";
import { toSeconds } from "@/lib/exam-time";
import { recordActivity } from "@/lib/progress";
import { readSession, saveAttempt, writeSession, type ExamAttempt, type ExamOutcome, type ExamSession } from "@/lib/exam-history";

const MODULE_MS = exams.minutes * 60 * 1000;

function clock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

class LockedError extends Error {}

async function post<T>(body: unknown): Promise<T> {
  const response = await fetch("/api/exam", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (response.status === 403) {
    // The teacher has not opened this variant (lib/test-lock.ts): say so instead of "no internet".
    const data = (await response.json().catch(() => ({}))) as { message?: string };
    throw new LockedError(data.message ?? "Bu test hali sizga ochilmagan.");
  }
  if (!response.ok) throw new Error(String(response.status));
  return (await response.json()) as T;
}

export function Choices({
  item,
  value,
  onPick,
  struck,
  striking,
  onStrike,
}: {
  item: ExamItem;
  value: string;
  onPick: (letter: string) => void;
  struck: string[];
  striking: boolean;
  onStrike: (letter: string) => void;
}) {
  return (
    <>
      <div className="mt-4 space-y-2" role="radiogroup" aria-label="Javob variantlari">
        {(item.choices ?? []).map((choice) => {
          const picked = value === choice.letter;
          const crossed = struck.includes(choice.letter);
          return (
            <div key={choice.letter} className="flex items-stretch gap-2">
              <button
                type="button"
                role="radio"
                aria-checked={picked}
                aria-describedby={crossed ? `struck-${item.id}` : undefined}
                onClick={() => onPick(picked ? "" : choice.letter)}
                className={`flex min-w-0 flex-1 items-start gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  picked ? "border-selected bg-hover" : "border-line bg-surface hover:bg-hover"
                } ${crossed ? "opacity-50" : ""}`}
              >
                <span
                  className={`grid size-7 shrink-0 place-items-center rounded-full border text-sm font-bold ${
                    picked ? "border-selected bg-selected text-on-selected" : "border-line text-ink"
                  }`}
                >
                  {choice.letter}
                </span>
                <span className={`pt-0.5 ${crossed ? "line-through decoration-2" : ""}`}>
                  <span lang="en" className="lang-en">
                    <M>{choice.en}</M>
                  </span>
                  {choice.uz !== choice.en && (
                    <>
                      <span className="lang-both text-ink-muted"> / </span>
                      <span lang="uz" className="lang-uz text-uz">
                        <M>{choice.uz}</M>
                      </span>
                    </>
                  )}
                </span>
              </button>
              {striking && (
                <button
                  type="button"
                  onClick={() => onStrike(choice.letter)}
                  aria-pressed={crossed}
                  aria-label={crossed ? `${choice.letter} variantini qaytarish` : `${choice.letter} variantini chizib tashlash`}
                  className="btn w-11 shrink-0 justify-center px-0 text-xs"
                >
                  {crossed ? <Undo2 className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
                </button>
              )}
            </div>
          );
        })}
      </div>
      <span id={`struck-${item.id}`} hidden>
        chizib tashlangan
      </span>
    </>
  );
}

export function GridInput({ item, value, onChange }: { item: ExamItem; value: string; onChange: (text: string) => void }) {
  return (
    <div className="mt-4 max-w-sm">
      <label className="text-sm font-semibold text-heading" htmlFor={`spr-${item.id}`}>
        Javobingiz
      </label>
      <input
        id={`spr-${item.id}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        maxLength={12}
        placeholder="masalan 3/4 yoki -2.5"
        className="field mt-1 h-11 text-lg"
      />
      <p className="mt-1.5 text-sm text-ink-muted">
        Ko&apos;rinishi: <span className="font-serif text-base text-heading">{value.trim() ? <M>{value.trim()}</M> : "—"}</span>
      </p>
      <p className="mt-1 text-xs leading-relaxed text-ink-muted">
        Kasr (3/4) yoki o&apos;nli kasr (0.75) yozing. Aralash son (1 1/2) qabul qilinmaydi. Manfiy son uchun «-» belgisi.
      </p>
    </div>
  );
}

/** One full practice test: module 1, routing, module 2, results. */
export function ExamRunner({ form }: { form: number }) {
  const data = findForm(form)!;
  const [session, setSession] = useState<ExamSession | null>(null);
  const [resumable, setResumable] = useState<ExamSession | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [showGrid, setShowGrid] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [striking, setStriking] = useState(false);
  const [clockHidden, setClockHidden] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [outcome, setOutcome] = useState<ExamAttempt | null>(null);
  const submitting = useRef(false);
  // How long each question has been on the screen. Kept outside the state: it changes all the time and nothing shows it.
  const spent = useRef<Record<string, number>>({});
  const bankTime = useRef(() => {});

  useEffect(() => {
    const saved = readSession();
    if (saved && saved.form === form) setResumable(saved);
  }, [form]);

  useFocusTime(Boolean(session));

  // Save every change, so a refresh resumes where the student was.
  useEffect(() => {
    if (session) writeSession({ ...session, spent: spent.current });
  }, [session]);

  useEffect(() => {
    if (!session) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [session]);

  const items = useMemo<ExamItem[]>(() => {
    if (!session) return [];
    return session.phase === "m1" ? data.modules.m1 : data.modules[secondModule(session.route as Route)];
  }, [session, data]);
  const answers = session ? (session.phase === "m1" ? session.m1 : session.m2) : {};
  const item = items[session?.index ?? 0];
  const left = session ? session.deadline - now : MODULE_MS;

  // Only the open question counts, and only while the page is in view.
  const openId = session && !reviewing ? item?.id : undefined;
  useEffect(() => {
    if (!openId) return;
    let from = Date.now();
    const bank = () => {
      const time = Date.now();
      spent.current = { ...spent.current, [openId]: (spent.current[openId] ?? 0) + time - from };
      from = time;
    };
    let away = document.hidden;
    const onView = () => {
      if (document.hidden) bank();
      else from = Date.now();
      away = document.hidden;
    };
    bankTime.current = () => {
      if (!away) bank();
    };
    document.addEventListener("visibilitychange", onView);
    return () => {
      bankTime.current();
      bankTime.current = () => {};
      document.removeEventListener("visibilitychange", onView);
    };
  }, [openId]);

  // Load the module's figures at once, so a lost connection does not hide one in the middle of the test.
  useEffect(() => {
    for (const row of items) if (row.figure) new window.Image().src = figureUrl(row.figure);
  }, [items]);

  function start() {
    const begin = Date.now();
    setNow(begin);
    spent.current = {};
    setSession({ form, phase: "m1", route: null, m1: {}, m2: {}, flags: [], index: 0, deadline: begin + MODULE_MS, startedAt: begin });
    setResumable(null);
  }

  function update(patch: Partial<ExamSession>) {
    setSession((previous) => (previous ? { ...previous, ...patch } : previous));
  }

  function answer(text: string) {
    if (!session || !item) return;
    const key = session.phase;
    update({ [key]: { ...session[key], [item.id]: text } } as Partial<ExamSession>);
  }

  // Crossing out a choice, like the eliminator on the real test. Picking a crossed choice brings it back.
  function toggleStrike(letter: string) {
    if (!session || !item) return;
    const all = session.struck ?? {};
    const current = all[item.id] ?? [];
    const next = current.includes(letter) ? current.filter((l) => l !== letter) : [...current, letter];
    update({ struck: { ...all, [item.id]: next } });
  }

  function pick(letter: string) {
    if (!session || !item) return;
    const key = session.phase;
    const crossed = session.struck?.[item.id] ?? [];
    const patch: Partial<ExamSession> = { [key]: { ...session[key], [item.id]: letter } } as Partial<ExamSession>;
    if (letter && crossed.includes(letter)) patch.struck = { ...session.struck, [item.id]: crossed.filter((l) => l !== letter) };
    update(patch);
  }

  function toggleFlag() {
    if (!session || !item) return;
    const flags = session.flags.includes(item.id) ? session.flags.filter((id) => id !== item.id) : [...session.flags, item.id];
    update({ flags });
  }

  function go(index: number) {
    update({ index: Math.min(Math.max(0, index), items.length - 1) });
    setShowGrid(false);
    setReviewing(false);
  }

  const finishModule = useCallback(async () => {
    if (!session || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      if (session.phase === "m1") {
        const { route } = await post<{ route: Route }>({ form, step: "route", m1: session.m1 });
        const begin = Date.now();
        setNow(begin);
        setSession({ ...session, phase: "m2", route, index: 0, deadline: begin + MODULE_MS });
        setReviewing(false);
        window.scrollTo({ top: 0 });
      } else {
        const result = await post<ExamOutcome>({ form, step: "finish", m1: session.m1, m2: session.m2 });
        bankTime.current();
        const attempt: ExamAttempt = {
          ...result,
          times: toSeconds(spent.current),
          form,
          finishedAt: Date.now(),
          seconds: Math.round((Date.now() - session.startedAt) / 1000),
        };
        saveAttempt(attempt);
        recordActivity(Object.values(result.results).filter((row) => row.result !== "blank").length);
        writeSession(null);
        setSession(null);
        setOutcome(attempt);
        window.scrollTo({ top: 0 });
      }
    } catch (failure) {
      setError(failure instanceof LockedError ? failure.message : "Yuborib bo'lmadi. Internetni tekshirib, qayta bosing. Javoblaringiz saqlangan.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }, [session, form]);

  // Time is up: hand the module in as it stands, like the real test.
  useEffect(() => {
    if (session && left <= 0 && !busy && !error) void finishModule();
  }, [session, left, busy, error, finishModule]);

  if (outcome) return <ExamResults attempt={outcome} />;

  if (!session) {
    return (
      <div className="card mt-6 space-y-4 p-6">
        <h2 className="font-serif text-2xl text-heading">Boshlashdan oldin</h2>
        <ul className="list-disc space-y-1.5 pl-5 leading-relaxed text-ink">
          <li>Ikki modul, har birida 22 ta savol va {exams.minutes} daqiqa vaqt. Jami 44 savol, 70 daqiqa.</li>
          <li>
            Har modulda 16 ta test (A–D) va 6 ta javob yoziladigan savol. Javobni istalgan vaqt o&apos;zgartirish, savolni belgilab
            qo&apos;yib keyin qaytish mumkin.
          </li>
          <li>
            2-modul 1-modul natijasiga qarab tanlanadi: yaxshi ishlasangiz qiyinroq modul chiqadi va yuqori ball olish imkoni ochiladi.
          </li>
          <li>Desmos kalkulyatori va formulalar varag&apos;i hamma savolda ochiq, xuddi haqiqiy SAT&apos;dagidek.</li>
          <li>
            «Chizish» tugmasi bilan noto&apos;g&apos;ri deb bilgan variantlarni chizib tashlash, ko&apos;z belgisi bilan vaqtni yashirish mumkin.
          </li>
          <li>Vaqt tugasa, modul o&apos;zi topshiriladi. Javob berilmagan savol xato hisoblanadi, shuning uchun hech birini bo&apos;sh qoldirmang.</li>
          <li>Natija taxminiy ball bo&apos;ladi (200–800 shkalasida), har bir savolning yechimi bilan.</li>
        </ul>
        <div className="flex flex-wrap gap-2">
          {resumable && (
            <button type="button" className="btn-primary" onClick={() => {
                spent.current = resumable.spent ?? {};
                setSession(resumable);
                setNow(Date.now());
              }}>
              Davom ettirish ({resumable.phase === "m1" ? "1" : "2"}-modul)
            </button>
          )}
          <button type="button" className={resumable ? "btn" : "btn-primary"} onClick={start}>
            {resumable ? "Boshidan boshlash" : "Testni boshlash"}
          </button>
          <Link href="/test" className="btn">
            Variantlar ro&apos;yxati
          </Link>
        </div>
      </div>
    );
  }

  const answered = items.filter((row) => (answers[row.id] ?? "").trim()).length;
  const lowTime = left < 5 * 60 * 1000;
  const moduleLabel = session.phase === "m1" ? "1-modul" : `2-modul · ${session.route === "hard" ? "qiyinroq" : "osonroq"}`;

  const grid = (
    <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-11">
      {items.map((row, index) => {
        const done = !!(answers[row.id] ?? "").trim();
        const flagged = session.flags.includes(row.id);
        const current = index === session.index && !reviewing;
        return (
          <button
            key={row.id}
            type="button"
            onClick={() => go(index)}
            aria-label={`${index + 1}-savol${done ? ", javob berilgan" : ""}${flagged ? ", belgilangan" : ""}`}
            className={`relative h-9 rounded-md border text-sm font-semibold tabular-nums ${
              current ? "ring-2 ring-brand" : ""
            } ${done ? "border-selected bg-selected text-on-selected" : "border-dashed border-line bg-surface text-ink"}`}
          >
            {index + 1}
            {flagged && <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-bad" aria-hidden />}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="mt-4">
      <div className="sticky top-0 z-30 -mx-4 flex items-center gap-2 border-b border-line bg-surface/95 px-4 py-2 backdrop-blur sm:mx-0 sm:rounded-lg sm:border">
        <span className="text-sm font-semibold text-heading">{moduleLabel}</span>
        {clockHidden && !lowTime ? (
          <button
            type="button"
            onClick={() => setClockHidden(false)}
            className="btn ml-auto h-8 px-2 text-xs"
            aria-label="Vaqtni ko'rsatish"
          >
            <Eye className="size-4" aria-hidden /> Vaqt
          </button>
        ) : (
          <span className="ml-auto inline-flex items-center gap-1">
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-sm tabular-nums ${
                lowTime ? "bg-bad-bg text-bad" : "text-ink"
              }`}
              role="timer"
              aria-label="Qolgan vaqt"
            >
              <Clock className="size-4" aria-hidden /> {clock(left)}
            </span>
            {!lowTime && (
              <button
                type="button"
                onClick={() => setClockHidden(true)}
                className="grid size-8 place-items-center rounded-md text-ink-muted hover:bg-hover"
                aria-label="Vaqtni yashirish"
                title="Vaqtni yashirish (oxirgi 5 daqiqada o'zi chiqadi)"
              >
                <EyeOff className="size-4" aria-hidden />
              </button>
            )}
          </span>
        )}
        <ExamTools />
      </div>

      {error && (
        <p role="alert" className="mt-3 flex items-center gap-2 rounded-lg border border-bad/40 bg-bad-bg px-3 py-2 text-sm text-bad">
          <TriangleAlert className="size-4 shrink-0" aria-hidden /> {error}
        </p>
      )}

      {reviewing ? (
        <section className="card mt-4 p-5">
          <h2 className="font-serif text-2xl text-heading">{moduleLabel}: tekshiruv</h2>
          <p className="mt-1 text-ink-muted">
            {answered} / {items.length} savolga javob berilgan.
            {answered < items.length && " Bo'sh savollar xato hisoblanadi, ularga qaytib, taxmin bo'lsa ham javob yozing."}
          </p>
          <div className="mt-4">{grid}</div>
          <p className="mt-3 flex flex-wrap gap-4 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded bg-selected" /> javob bor
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded border border-dashed border-line" /> bo&apos;sh
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-bad" /> belgilangan
            </span>
          </p>
          <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
            <button type="button" className="btn" onClick={() => setReviewing(false)}>
              <ArrowLeft className="size-4" aria-hidden /> Savollarga qaytish
            </button>
            <button type="button" className="btn-primary" onClick={() => void finishModule()} disabled={busy}>
              {busy ? "Yuborilmoqda…" : session.phase === "m1" ? "1-modulni topshirish" : "Testni yakunlash"}
            </button>
          </div>
          {session.phase === "m1" && (
            <p className="mt-2 text-xs text-ink-muted">Topshirgandan keyin 1-modulga qaytib bo&apos;lmaydi. 2-modul uchun vaqt yangidan boshlanadi.</p>
          )}
        </section>
      ) : (
        item && (
          <article className="card mt-4 p-5">
            <div className="mb-3 flex items-center gap-2 border-b border-line pb-3">
              <span className="grid size-8 place-items-center rounded-md bg-selected text-sm font-bold text-on-selected">{session.index + 1}</span>
              <button type="button" onClick={toggleFlag} aria-pressed={session.flags.includes(item.id)} className="btn h-8 px-2 text-xs">
                {session.flags.includes(item.id) ? (
                  <BookmarkCheck className="size-4 text-bad" aria-hidden />
                ) : (
                  <Bookmark className="size-4" aria-hidden />
                )}
                Keyinroq ko&apos;rish
              </button>
              {item.type === "mc" ? (
                <button
                  type="button"
                  onClick={() => setStriking((on) => !on)}
                  aria-pressed={striking}
                  className={`btn ml-auto h-8 px-2 text-xs ${striking ? "border-selected bg-hover" : ""}`}
                  title="Noto'g'ri deb bilgan variantlarni chizib tashlang"
                >
                  <Strikethrough className="size-4" aria-hidden /> Chizish
                </button>
              ) : (
                <span className="ml-auto text-xs text-ink-muted">Javobni yozing</span>
              )}
            </div>
            <div className="text-lg">
              <ExamFigure item={item} className="mx-auto mb-4" />
              <Prompt en={item.promptEn} uz={item.promptUz} />
            </div>
            {item.type === "mc" ? (
              <Choices
                item={item}
                value={answers[item.id] ?? ""}
                onPick={pick}
                struck={session.struck?.[item.id] ?? []}
                striking={striking}
                onStrike={toggleStrike}
              />
            ) : (
              <GridInput item={item} value={answers[item.id] ?? ""} onChange={answer} />
            )}
          </article>
        )
      )}

      {!reviewing && (
        <div className="mt-4 flex items-center gap-2">
          <button type="button" className="btn" onClick={() => go(session.index - 1)} disabled={session.index === 0} aria-label="Oldingi savol">
            <ArrowLeft className="size-4" aria-hidden /> <span className="hidden sm:inline">Oldingi</span>
          </button>
          <button type="button" className="btn mx-auto" onClick={() => setShowGrid((open) => !open)} aria-expanded={showGrid}>
            <Grid3x3 className="size-4" aria-hidden /> {session.index + 1} / {items.length}
          </button>
          {session.index < items.length - 1 ? (
            <button type="button" className="btn-primary" onClick={() => go(session.index + 1)} aria-label="Keyingi savol">
              <span className="hidden sm:inline">Keyingi</span> <ArrowRight className="size-4" aria-hidden />
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={() => setReviewing(true)}>
              Tekshiruvga o&apos;tish <ArrowRight className="size-4" aria-hidden />
            </button>
          )}
        </div>
      )}
      {showGrid && !reviewing && (
        <div className="card mt-3 p-4">
          {grid}
          <button type="button" className="btn mt-3 h-8 text-xs" onClick={() => (setReviewing(true), setShowGrid(false))}>
            Modul tekshiruviga o&apos;tish
          </button>
        </div>
      )}
    </div>
  );
}
