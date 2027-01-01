"use client";

import { useTitle } from "@/components/lesson-titles";
import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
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
import { recordActivity, recordPlacement } from "@/lib/progress";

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
/** English for the level notes in data/placement.json. */
const NOTE_EN: Record<number, string> = {
  1: "Start with fractions, percents and exponents: every later topic builds on them.",
  2: "Your number sense is good. Next comes algebra: linear equations and lines.",
  3: "Your algebra is solid. Next: quadratics, functions, percent change and statistics.",
  4: "The main topics are good. Now the hard SAT questions: parabolas, radical equations, geometry.",
  5: "You passed every stage. Find out your score with full practice tests.",
};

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
                {index + 1}. <T uz={stage.uz} en={stage.en} />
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
  const titleOf = useTitle();
  const titles = useMemo(() => new Map(lessons.map((lesson) => [lesson.code, lesson.title])), [lessons]);
  const { outcome } = record;
  const info = levelInfo(outcome.level);
  const items = asExamItems(placement.items).filter((item) => record.results[item.id]);
  return (
    <div className="mt-6 space-y-6">
      <section className="card p-5 sm:p-6">
        <p className="text-sm text-ink-muted"><T uz={"Sizning darajangiz"} en={"Your level"} /></p>
        <p className="mt-1 font-serif text-4xl text-heading">
          {outcome.level}<T uz={"-daraja"} en={"-level"} />{" "}<span className="text-2xl text-ink-muted">· <T uz={info.uz} en={info.en} /></span>
        </p>
        <div className="mt-3">
          <LevelSteps level={outcome.level} />
        </div>
        <p className="prose-text mt-3">
          <T uz={info.note} en={NOTE_EN[info.level]} />
        </p>
        <div className="mt-5">
          <StageRows outcome={outcome} />
        </div>
        <div className="mt-6 border-t border-line pt-5">
          {outcome.start ? (
            <>
              <h2 className="font-serif text-xl text-heading"><T uz={"Shu darsdan boshlang"} en={"Start with this lesson"} /></h2>
              <p className="mt-1 text-ink-muted"><T uz={"Test to'xtagan bosqichda xato qilgan mavzularingizning kurs tartibidagi birinchisi."} en={"The first of the topics you missed at the stage where the test stopped, in course order."} /></p>
              <Link href={`/dars/${outcome.start}`} className="btn-primary mt-3 min-h-11 px-4 text-base">
                <BookOpen className="size-5 shrink-0" aria-hidden /> {outcome.start}. {titleOf(outcome.start, titles.get(outcome.start) ?? "")}
              </Link>
            </>
          ) : (
            <>
              <h2 className="font-serif text-xl text-heading"><T uz={"To'liq testga tayyorsiz"} en={"You are ready for the full test"} /></h2>
              <p className="mt-1 text-ink-muted"><T uz={"To'liq amaliy test taxminiy SAT ballingizni ko'rsatadi."} en={"A full practice test shows your estimated SAT score."} /></p>
              <Link href="/test" className="btn-primary mt-3 h-11 px-4 text-base">
                <T uz={"To'liq test"} en={"Full test"} />{" "}<ArrowRight className="size-5" aria-hidden />
              </Link>
            </>
          )}
          {outcome.review.length > 0 && (
            <div className="mt-5">
              <p className="text-sm font-semibold text-heading"><T uz={"Takrorlab oling"} en={"Review these"} /></p>
              <p className="text-sm text-ink-muted"><T uz={"O'tgan bosqichlaringizda xato qilgan mavzular."} en={"Topics you missed in the stages you passed."} /></p>
              <ol className="mt-2 divide-y divide-line rounded-lg border border-line">
                {outcome.review.map((code) => (
                  <li key={code}>
                    <Link href={`/dars/${code}`} className="flex min-h-11 items-center gap-3 px-3 py-2 hover:bg-hover">
                      <span className="w-9 shrink-0 font-semibold tabular-nums text-brand">{code}</span>
                      <span className="min-w-0 flex-1 leading-snug text-ink">{titleOf(code, titles.get(code) ?? "")}</span>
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
            <><T uz={"Natija o'qituvchingizga yuborildi ("} en={"The result was sent to your teacher ("} />{new Date(record.at).toLocaleDateString("en-GB")}).</>
          ) : (
            <>
              <T uz={"Natija faqat shu qurilmada saqlandi. O'qituvchingiz ko'rishi uchun"} en={"The result was saved only on this device. For your teacher to see it,"} />{" "}
              <Link href="/kirish" className="underline">
                <T uz={"sinfga kiring"} en={"join your class"} />
              </Link>{" "}
              <T uz={"va testni o'sha yerda topshiring."} en={"and take the test there."} />
            </>
          )}
        </p>
      </section>

      {items.length > 0 && (
        <section>
          <h2 className="font-serif text-xl text-heading"><T uz={"Savollar va yechimlar"} en={"Questions and solutions"} /></h2>
          <ul className="mt-3 space-y-1.5">
            {items.map((item) => (
              <Review key={item.id} item={item} result={record.results[item.id]} number={String(item.number)} />
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Link href="/" className="btn">
          <T uz={"Bugungi reja"} en={"Today's plan"} />
        </Link>
        {onAgain ? (
          <button type="button" className="btn" onClick={onAgain}>
            <RotateCcw className="size-4" aria-hidden />{" "}<T uz={"Qayta topshirish"} en={"Take it again"} />
          </button>
        ) : (
          server.signedIn && <p className="text-sm text-ink-muted"><T uz={"Qayta topshirish uchun o'qituvchingiz ruxsat beradi."} en={"Your teacher has to allow a retake."} /></p>
        )}
      </div>
    </div>
  );
}

export function PlacementView({ lessons }: { lessons: Lesson[] }) {
  const en = useEn();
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
        if (data.latest) {
          writeItem(RECORD, JSON.stringify(data.latest));
          recordPlacement(data.latest.at, data.latest.outcome);
        }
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
      recordPlacement(finished.at, finished.outcome);
      setRecord(finished);
      if (data.saved) setServer((previous) => ({ ...(previous ?? { signedIn: true }), latest: finished, canTake: false }));
      setSaved(null);
      setIntro(false);
      store(null);
      window.scrollTo({ top: 0 });
    } catch {
      setError((en ? "Could not send. Check the internet and press again. Your answers are saved." : "Yuborib bo'lmadi. Internetni tekshirib, qayta bosing. Javoblaringiz saqlangan."));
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
          <T uz={"Kasrdan SAT savollarigacha 4 bosqich, har bosqichda 6 ta savol. Bosqichdan o'tish uchun kamida"} en={"4 stages from fractions to SAT questions, 6 questions each. To pass a stage you need at least"} />{" "}{placement.pass}{" "}<T uz={"tasi to'g'ri bo'lishi kerak; o'tolmasangiz, test shu yerda tugaydi. Natijada darajangiz (1 dan 5 gacha) va qaysi darsdan boshlash kerakligi chiqadi."} en={"correct; otherwise the test ends there. You get your level (1 to 5) and the lesson to start with."} />
        </p>
        <ul className="mt-4 list-disc space-y-1.5 pl-5 leading-relaxed text-ink">
          <li><T uz={"Taxminan 20–30 daqiqa. Vaqt cheklanmagan. Qog'oz va ruchka oling."} en={"About 20–30 minutes. No time limit. Have paper and a pen ready."} /></li>
          <li><T uz={"Bilmasangiz, «Bilmayman» ni bosing. Taxmin qilmang: daraja shunda aniqroq chiqadi."} en={"If you don't know, press “I don't know”. Don't guess: the level is more accurate that way."} /></li>
          {server.signedIn ? (
            <li>
              {server.name}<T uz={", natijangiz o'qituvchingizga boradi. Test bir marta topshiriladi; qayta topshirishga o'qituvchi ruxsat beradi."} en={", your result goes to your teacher. You take the test once; a retake needs your teacher's permission."} />
            </li>
          ) : (
            <li>
              <T uz={"Natija o'qituvchiga borishi uchun avval"} en={"To send the result to your teacher, first"} />{" "}
              <Link href="/kirish" className="underline">
                <T uz={"sinfga kiring"} en={"join your class"} />
              </Link>
              <T uz={". Kirmasangiz, natija faqat shu qurilmada qoladi."} en={". Otherwise the result stays on this device."} />
            </li>
          )}
          <li><T uz={"Yarmida to'xtasangiz, javoblar shu qurilmada saqlanadi."} en={"If you stop halfway, your answers are saved on this device."} /></li>
        </ul>
        <div className="mt-5 flex flex-wrap gap-2">
          {saved && (
            <button type="button" className="btn-primary h-11 px-4 text-base" onClick={() => store(saved)}>
              <T uz={"Davom ettirish ("} en={"Continue ("} />{saved.stage}-bosqich)
            </button>
          )}
          <button type="button" className={`${saved ? "btn" : "btn-primary"} h-11 px-4 text-base`} onClick={() => store({ stage: 1, index: 0, answers: {} })}>
            {saved ? <T uz={"Boshidan"} en={"Start over"} /> : <T uz={"Boshlash"} en={"Start"} />}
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
              <T uz={"Oldingi natija"} en={"Previous result"} />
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
          <T uz={"Keyingisi:"} en={"Next:"} />{" "}{session.stage}-bosqich, «<T uz={placement.stages[session.stage - 1].uz} en={placement.stages[session.stage - 1].en} /><T uz={"». Savollar qiyinroq bo'ladi."} en={"”. The questions get harder."} />
        </p>
        <button type="button" className="btn-primary mx-auto mt-5 h-11 px-5 text-base" onClick={() => store({ ...session, between: false })}>
          <T uz={"Davom etish"} en={"Continue"} />{" "}<ArrowRight className="size-5" aria-hidden />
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
        {session.stage}-bosqich / {STAGE_COUNT} · <T uz={placement.stages[session.stage - 1].uz} en={placement.stages[session.stage - 1].en} />
      </p>
      <div className="mt-2 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-hover" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={session.index + 1} aria-label={(en ? "Questions" : "Savollar")}>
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
          aria-label={(en ? "Previous question" : "Oldingi savol")}
          disabled={session.index === 0 || busy}
          onClick={() => store({ ...session, index: session.index - 1 })}
        >
          <ArrowLeft className="size-5" aria-hidden />
        </button>
        <button type="button" className="btn ml-auto h-11 px-4 text-base" disabled={busy} onClick={() => forward({ ...session.answers, [item.id]: "" })}>
          <T uz={"Bilmayman"} en={"I don't know"} />
        </button>
        <button type="button" className="btn-primary h-11 px-5 text-base" disabled={busy || !value.trim()} onClick={() => forward(session.answers)}>
          {busy ? <T uz={"Tekshirilmoqda…"} en={"Checking…"} /> : isLast ? (session.stage === STAGE_COUNT ? <T uz={"Yakunlash"} en={"Finish"} /> : <T uz={"Bosqichni yakunlash"} en={"Finish the stage"} />) : <T uz={"Keyingisi"} en={"Next"} />}
          {!isLast && <ArrowRight className="size-5" aria-hidden />}
        </button>
      </div>
    </div>
  );
}
