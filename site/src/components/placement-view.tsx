"use client";

import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ExamFigure, figureUrl } from "@/components/exam-figure";
import { Review } from "@/components/exam-results";
import { Choices, GridInput } from "@/components/exam-runner";
import { Prompt } from "@/components/text";
import { useFocusTime } from "@/lib/chrome";
import type { ExamItemResult } from "@/lib/exam-history";
import { readItem, writeItem } from "@/lib/local-store";
import {
  STAGE_COUNT,
  TOP_LEVEL,
  asExamItems,
  cleanOutcome,
  levelInfo,
  placement,
  stageItems,
  type PlacementOutcome,
  type PlacementRecord,
} from "@/lib/placement";
import { recordActivity } from "@/lib/progress";

type Lesson = { code: string; title: string };
/** The test in progress: the stage shown, the question within it, every answer so far ("" is "I don't know"). */
type Session = { stage: number; index: number; answers: Record<string, string>; between?: boolean };
type Server = { signedIn: boolean; name?: string; latest?: PlacementRecord | null; canTake?: boolean };

const SESSION = "sat-placement-session-v1";
/** The last finished test on this device, with solutions. */
const RECORD = "sat-placement-v1";

function readJson<T>(key: string): T | null {
  try {
    return JSON.parse(readItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}

function readSession(): Session | null {
  const row = readJson<Session>(SESSION);
  return row && row.stage >= 1 && row.stage <= STAGE_COUNT && row.answers && typeof row.answers === "object" ? { ...row, index: Math.max(0, Math.min(Number(row.index) || 0, 5)) } : null;
}

function readRecord(): PlacementRecord | null {
  const row = readJson<PlacementRecord>(RECORD);
  const outcome = cleanOutcome(row?.outcome);
  return row && outcome && typeof row.at === "number" ? { at: row.at, outcome, results: row.results ?? {} } : null;
}

/** The level as a row of five steps, filled up to the student's level. */
export function LevelSteps({ level }: { level: number }) {
  return (
    <div className="flex gap-1" aria-hidden>
      {Array.from({ length: TOP_LEVEL }, (_, index) => (
        <span key={index} className={`h-2 flex-1 rounded-full ${index < level ? "bg-brand" : "bg-hover"}`} />
      ))}
    </div>
  );
}

/** Each stage with its score; stages the test did not reach are shown as not opened. */
export function StageRows({ outcome }: { outcome: PlacementOutcome }) {
  return (
    <ul className="space-y-2.5">
      {placement.stages.map((stage, index) => {
        const row = outcome.stages[index];
        return (
          <li key={stage.id}>
            <div className="flex justify-between gap-3 text-sm">
              <span className={`font-semibold ${row ? "text-heading" : "text-ink-muted"}`}>
                {index + 1}. {stage.uz}
              </span>
              <span className="shrink-0 tabular-nums text-ink-muted">{row ? `${row.correct}/${row.total}` : "ochilmadi"}</span>
            </div>
            <div className="mt-1 flex gap-1" aria-hidden>
              {Array.from({ length: row?.total ?? 6 }, (_, cell) => (
                <span key={cell} className={`h-2 flex-1 rounded-full ${row && cell < row.correct ? (row.passed ? "bg-good" : "bg-warn") : "bg-hover"}`} />
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Result({
  record,
  lessons,
  server,
  onAgain,
}: {
  record: PlacementRecord;
  lessons: Lesson[];
  server: Server;
  onAgain: (() => void) | null;
}) {
  const titles = useMemo(() => new Map(lessons.map((lesson) => [lesson.code, lesson.title])), [lessons]);
  const { outcome } = record;
  const info = levelInfo(outcome.level);
  const items = asExamItems(placement.items).filter((item) => record.results[item.id]);
  return (
    <div className="mt-6 space-y-6">
      <section className="card p-5 sm:p-6">
        <p className="text-sm text-ink-muted">Sizning darajangiz</p>
        <p className="mt-1 font-serif text-4xl text-heading">
          {outcome.level}-daraja <span className="text-2xl text-ink-muted">· {info.uz}</span>
        </p>
        <div className="mt-3">
          <LevelSteps level={outcome.level} />
        </div>
        <p className="prose-text mt-3">{info.note}</p>
        <div className="mt-5">
          <StageRows outcome={outcome} />
        </div>
        <div className="mt-6 border-t border-line pt-5">
          {outcome.start ? (
            <>
              <h2 className="font-serif text-xl text-heading">Shu darsdan boshlang</h2>
              <p className="mt-1 text-ink-muted">Test to&apos;xtagan bosqichda xato qilgan mavzularingizning kurs tartibidagi birinchisi.</p>
              <Link href={`/dars/${outcome.start}`} className="btn-primary mt-3 min-h-11 px-4 text-base">
                <BookOpen className="size-5 shrink-0" aria-hidden /> {outcome.start}. {titles.get(outcome.start)}
              </Link>
            </>
          ) : (
            <>
              <h2 className="font-serif text-xl text-heading">To&apos;liq testga tayyorsiz</h2>
              <p className="mt-1 text-ink-muted">To&apos;liq amaliy test taxminiy SAT ballingizni ko&apos;rsatadi.</p>
              <Link href="/test" className="btn-primary mt-3 h-11 px-4 text-base">
                To&apos;liq test <ArrowRight className="size-5" aria-hidden />
              </Link>
            </>
          )}
          {outcome.review.length > 0 && (
            <div className="mt-5">
              <p className="text-sm font-semibold text-heading">Takrorlab oling</p>
              <p className="text-sm text-ink-muted">O&apos;tgan bosqichlaringizda xato qilgan mavzular.</p>
              <ol className="mt-2 divide-y divide-line rounded-lg border border-line">
                {outcome.review.map((code) => (
                  <li key={code}>
                    <Link href={`/dars/${code}`} className="flex min-h-11 items-center gap-3 px-3 py-2 hover:bg-hover">
                      <span className="w-9 shrink-0 font-semibold tabular-nums text-brand">{code}</span>
                      <span className="min-w-0 flex-1 leading-snug text-ink">{titles.get(code)}</span>
                      <ArrowRight className="size-4 shrink-0 text-ink-muted" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
        <p className="mt-5 text-xs leading-relaxed text-ink-muted">
          {server.signedIn ? (
            <>Natija o&apos;qituvchingizga yuborildi ({new Date(record.at).toLocaleDateString("en-GB")}).</>
          ) : (
            <>
              Natija faqat shu qurilmada saqlandi. O&apos;qituvchingiz ko&apos;rishi uchun{" "}
              <Link href="/kirish" className="underline">
                sinfga kiring
              </Link>{" "}
              va testni o&apos;sha yerda topshiring.
            </>
          )}
        </p>
      </section>

      {items.length > 0 && (
        <section>
          <h2 className="font-serif text-xl text-heading">Savollar va yechimlar</h2>
          <ul className="mt-3 space-y-1.5">
            {items.map((item) => (
              <Review key={item.id} item={item} result={record.results[item.id]} number={String(item.number)} />
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Link href="/" className="btn">
          Bugungi reja
        </Link>
        {onAgain ? (
          <button type="button" className="btn" onClick={onAgain}>
            <RotateCcw className="size-4" aria-hidden /> Qayta topshirish
          </button>
        ) : (
          server.signedIn && <p className="text-sm text-ink-muted">Qayta topshirish uchun o&apos;qituvchingiz ruxsat beradi.</p>
        )}
      </div>
    </div>
  );
}

export function PlacementView({ lessons }: { lessons: Lesson[] }) {
  const [server, setServer] = useState<Server | null>(null);
  const [record, setRecord] = useState<PlacementRecord | null>(null);
  const [saved, setSaved] = useState<Session | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [intro, setIntro] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadServer = useCallback(async () => {
    try {
      const response = await fetch("/api/placement", { cache: "no-store" });
      const data = response.ok ? ((await response.json()) as Server) : { signedIn: false };
      setServer(data);
      // A signed-in student sees what the teacher sees, not a test taken earlier on this device without signing in.
      if (data.signedIn) {
        setRecord(data.latest ?? null);
        if (data.latest) writeItem(RECORD, JSON.stringify(data.latest));
      }
    } catch {
      setServer({ signedIn: false });
    }
  }, []);

  useEffect(() => {
    setSaved(readSession());
    setRecord(readRecord());
    void loadServer();
  }, [loadServer]);
  useFocusTime(session !== null && !session.between);

  const items = useMemo(() => (session ? asExamItems(stageItems(session.stage)) : []), [session]);
  useEffect(() => {
    for (const item of items) if (item.figure) new window.Image().src = figureUrl(item.figure);
  }, [items]);

  function store(next: Session | null) {
    setSession(next);
    writeItem(SESSION, JSON.stringify(next));
  }

  async function send(last: Session) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/placement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: last.answers }),
      });
      if (response.status === 409) {
        store(null);
        setSaved(null);
        await loadServer();
        setIntro(false);
        return;
      }
      if (!response.ok) throw new Error(String(response.status));
      const data = (await response.json()) as
        | { done: false; stage: number }
        | { done: true; at: number; outcome: PlacementOutcome; results: Record<string, ExamItemResult>; saved: boolean };
      if (!data.done) {
        store({ stage: data.stage, index: 0, answers: last.answers, between: true });
        window.scrollTo({ top: 0 });
        return;
      }
      const finished: PlacementRecord = { at: data.at, outcome: data.outcome, results: data.results };
      writeItem(RECORD, JSON.stringify(finished));
      recordActivity(Object.values(data.results).filter((row) => row.result !== "blank").length);
      setRecord(finished);
      if (data.saved) setServer((previous) => ({ ...(previous ?? { signedIn: true }), latest: finished, canTake: false }));
      setSaved(null);
      setIntro(false);
      store(null);
      window.scrollTo({ top: 0 });
    } catch {
      setError("Yuborib bo'lmadi. Internetni tekshirib, qayta bosing. Javoblaringiz saqlangan.");
    } finally {
      setBusy(false);
    }
  }

  if (!server) return <div className="mt-6 h-64" aria-hidden />;

  const locked = server.signedIn && server.canTake === false;

  if (!session) {
    if (record && (locked || (!intro && !saved))) {
      const again = locked ? null : () => setIntro(true);
      return <Result record={record} lessons={lessons} server={server} onAgain={again} />;
    }
    return (
      <div className="card mt-6 p-5 sm:p-6">
        <p className="prose-text">
          Kasrdan SAT savollarigacha 4 bosqich, har bosqichda 6 ta savol. Bosqichdan o&apos;tish uchun kamida {placement.pass} tasi to&apos;g&apos;ri
          bo&apos;lishi kerak; o&apos;tolmasangiz, test shu yerda tugaydi. Natijada darajangiz (1 dan 5 gacha) va qaysi darsdan boshlash kerakligi chiqadi.
        </p>
        <ul className="mt-4 list-disc space-y-1.5 pl-5 leading-relaxed text-ink">
          <li>Taxminan 20–30 daqiqa. Vaqt cheklanmagan. Qog&apos;oz va ruchka oling.</li>
          <li>Bilmasangiz, «Bilmayman» ni bosing. Taxmin qilmang: daraja shunda aniqroq chiqadi.</li>
          {server.signedIn ? (
            <li>
              {server.name}, natijangiz o&apos;qituvchingizga boradi. Test bir marta topshiriladi; qayta topshirishga o&apos;qituvchi ruxsat beradi.
            </li>
          ) : (
            <li>
              Natija o&apos;qituvchiga borishi uchun avval{" "}
              <Link href="/kirish" className="underline">
                sinfga kiring
              </Link>
              . Kirmasangiz, natija faqat shu qurilmada qoladi.
            </li>
          )}
          <li>Yarmida to&apos;xtasangiz, javoblar shu qurilmada saqlanadi.</li>
        </ul>
        <div className="mt-5 flex flex-wrap gap-2">
          {saved && (
            <button type="button" className="btn-primary h-11 px-4 text-base" onClick={() => store(saved)}>
              Davom ettirish ({saved.stage}-bosqich)
            </button>
          )}
          <button type="button" className={`${saved ? "btn" : "btn-primary"} h-11 px-4 text-base`} onClick={() => store({ stage: 1, index: 0, answers: {} })}>
            {saved ? "Boshidan" : "Boshlash"}
          </button>
          {record && (
            <button
              type="button"
              className="btn h-11"
              onClick={() => {
                setIntro(false);
                setSaved(null);
              }}
            >
              Oldingi natija
            </button>
          )}
        </div>
      </div>
    );
  }

  if (session.between) {
    const done = session.stage - 1;
    return (
      <div className="card mt-6 p-5 text-center sm:p-6">
        <CheckCircle2 className="mx-auto size-10 text-good" aria-hidden />
        <p className="mt-3 font-serif text-2xl text-heading">{done}-bosqichdan o&apos;tdingiz</p>
        <p className="mt-1 text-ink-muted">
          Keyingisi: {session.stage}-bosqich, «{placement.stages[session.stage - 1].uz}». Savollar qiyinroq bo&apos;ladi.
        </p>
        <button type="button" className="btn-primary mx-auto mt-5 h-11 px-5 text-base" onClick={() => store({ ...session, between: false })}>
          Davom etish <ArrowRight className="size-5" aria-hidden />
        </button>
      </div>
    );
  }

  const item = items[session.index];
  const value = session.answers[item.id] ?? "";
  const isLast = session.index === items.length - 1;
  const answer = (text: string) => store({ ...session, answers: { ...session.answers, [item.id]: text } });
  const forward = (answers: Record<string, string>) => {
    const next = { ...session, answers, index: Math.min(session.index + 1, items.length - 1) };
    store(next);
    if (isLast) void send(next);
    else window.scrollTo({ top: 0, behavior: "instant" });
  };

  return (
    <div className="mt-5">
      <p className="text-sm font-semibold text-brand">
        {session.stage}-bosqich / {STAGE_COUNT} · {placement.stages[session.stage - 1].uz}
      </p>
      <div className="mt-2 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-hover" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={session.index + 1} aria-label="Savollar">
          <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${((session.index + 1) / items.length) * 100}%` }} />
        </div>
        <span className="text-sm font-semibold tabular-nums text-ink-muted">
          {session.index + 1}/{items.length}
        </span>
      </div>
      <article key={item.id} className="card mt-4 p-5">
        <ExamFigure item={item} className="mx-auto mb-4" />
        <div className="text-lg">
          <Prompt en={item.promptEn} uz={item.promptUz} />
        </div>
        {item.type === "mc" ? (
          <Choices item={item} value={value} onPick={answer} struck={[]} striking={false} onStrike={() => undefined} />
        ) : (
          <GridInput item={item} value={value} onChange={answer} />
        )}
      </article>
      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-bad/40 bg-bad-bg px-3 py-2 text-sm text-bad">
          {error}
        </p>
      )}
      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          className="btn size-11 px-0"
          aria-label="Oldingi savol"
          disabled={session.index === 0 || busy}
          onClick={() => store({ ...session, index: session.index - 1 })}
        >
          <ArrowLeft className="size-5" aria-hidden />
        </button>
        <button type="button" className="btn ml-auto h-11 px-4 text-base" disabled={busy} onClick={() => forward({ ...session.answers, [item.id]: "" })}>
          Bilmayman
        </button>
        <button type="button" className="btn-primary h-11 px-5 text-base" disabled={busy || !value.trim()} onClick={() => forward(session.answers)}>
          {busy ? "Tekshirilmoqda…" : isLast ? (session.stage === STAGE_COUNT ? "Yakunlash" : "Bosqichni yakunlash") : "Keyingisi"}
          {!isLast && <ArrowRight className="size-5" aria-hidden />}
        </button>
      </div>
    </div>
  );
}
