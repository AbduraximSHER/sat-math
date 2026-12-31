"use client";

import { useTitle } from "@/components/lesson-titles";
import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import { ArrowLeft, ArrowRight, BookOpen, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ExamFigure, figureUrl } from "@/components/exam-figure";
import { Review } from "@/components/exam-results";
import { Choices, GridInput } from "@/components/exam-runner";
import { Prompt } from "@/components/text";
import { useFocusTime } from "@/lib/chrome";
import { blockScores, diagnosticItems, nextForm, skillsOf } from "@/lib/diagnostic";
import type { ExamItemResult } from "@/lib/exam-history";
import { readItem, writeItem } from "@/lib/local-store";
import { openGaps } from "@/lib/plan";
import { recordActivity, recordDiagnostic, useProgress } from "@/lib/progress";

type Lesson = { code: string; title: string };
type Session = { form: number; index: number; answers: Record<string, string> };
type Detail = { form: number; results: Record<string, ExamItemResult> };

const SESSION = "sat-diagnostic-session-v1";
/** Solutions of the last finished test. The score itself is part of the progress. */
const DETAIL = "sat-diagnostic-v1";

function readJson<T extends { form: number }>(key: string): T | null {
  try {
    const row = JSON.parse(readItem(key) ?? "null") as T | null;
    return row && diagnosticItems(row.form) ? row : null;
  } catch {
    return null;
  }
}

/** How each part of the course went, as bars. */
export function BlockBars({ form, skills }: { form: number; skills: Record<string, 0 | 1> }) {
  return (
    <ul className="space-y-2.5">
      {blockScores(form, skills).map((block) => (
        <li key={block.id}>
          <div className="flex justify-between gap-3 text-sm">
            <span className="font-semibold text-heading">{block.uz}</span>
            <span className="tabular-nums text-ink-muted">
              {block.correct}/{block.total}
            </span>
          </div>
          <div className="mt-1 flex gap-1" aria-hidden>
            {Array.from({ length: block.total }, (_, index) => (
              <span key={index} className={`h-2 flex-1 rounded-full ${index < block.correct ? "bg-good" : "bg-hover"}`} />
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Result({ lessons, onAgain }: { lessons: Lesson[]; onAgain: () => void }) {
  const titleOf = useTitle();
  const progress = useProgress();
  const [detail, setDetail] = useState<Detail | null>(null);
  const done = progress.diagnostic!;
  useEffect(() => {
    const saved = readJson<Detail>(DETAIL);
    setDetail(saved && saved.form === done.form ? saved : null);
  }, [done]);
  const titles = useMemo(() => new Map(lessons.map((lesson) => [lesson.code, lesson.title])), [lessons]);
  const order = useMemo(() => lessons.map((lesson) => lesson.code), [lessons]);
  const values = Object.values(done.skills);
  const correct = values.filter((value) => value === 1).length;
  const missed = order.filter((code) => done.skills[code] === 0);
  const gaps = openGaps(progress, order);
  const first = gaps[0];
  const items = diagnosticItems(done.form) ?? [];
  return (
    <div className="mt-6 space-y-6">
      <section className="card p-5 sm:p-6">
        <div className="flex items-baseline gap-3">
          <p className="font-serif text-5xl tabular-nums text-heading">
            {correct}
            <span className="text-2xl text-ink-muted">/{values.length}</span>
          </p>
          <p className="text-ink-muted"><T uz={"to'g'ri javob"} en={"correct answers"} /></p>
        </div>
        <div className="mt-5">
          <BlockBars form={done.form} skills={done.skills} />
        </div>
        <div className="mt-6 border-t border-line pt-5">
          {first ? (
            <>
              <h2 className="font-serif text-xl text-heading"><T uz={"Shu darsdan boshlang"} en={"Start with this lesson"} /></h2>
              <p className="mt-1 text-ink-muted"><T uz={"Bu — xato qilgan mavzularingizning kurs tartibidagi birinchisi. Keyingilari shunga tayanadi."} en={"It is the first of the topics you missed, in course order. The later ones build on it."} /></p>
              <Link href={`/dars/${first}`} className="btn-primary mt-3 min-h-11 px-4 text-base">
                <BookOpen className="size-5 shrink-0" aria-hidden /> {first}. {titleOf(first, titles.get(first) ?? "")}
              </Link>
            </>
          ) : (
            <>
              <h2 className="font-serif text-xl text-heading">{missed.length ? <T uz={"Zaif mavzular yopildi"} en={"Weak topics covered"} /> : <T uz={"Hamma mavzu mustahkam"} en={"Every topic is solid"} />}</h2>
              <p className="mt-1 text-ink-muted"><T uz={"Endi to'liq amaliy test ishlab, taxminiy ballingizni bilib oling."} en={"Now take a full practice test to find your estimated score."} /></p>
              <Link href="/test" className="btn-primary mt-3 h-11 px-4 text-base">
                <T uz={"To'liq test"} en={"Full test"} />{" "}<ArrowRight className="size-5" aria-hidden />
              </Link>
            </>
          )}
          {gaps.length > 1 && (
            <div className="mt-5">
              <p className="text-sm font-semibold text-heading"><T uz={"Undan keyin"} en={"After that"} /></p>
              <ol className="mt-2 divide-y divide-line rounded-lg border border-line">
                {gaps.slice(1).map((code) => (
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
          <T uz={"Har mavzudan bittadan savol: bu ball emas, boshlash nuqtasi. Darslarni o'qib, mashq qilganingizda tavsiya o'zi yangilanadi."} en={"One question per topic: this is not a score, it is a starting point. The advice updates as you read lessons and practise."} />
        </p>
      </section>

      {detail && (
        <section>
          <h2 className="font-serif text-xl text-heading"><T uz={"Savollar va yechimlar"} en={"Questions and solutions"} /></h2>
          <ul className="mt-3 space-y-1.5">
            {items.map((item) => detail.results[item.id] && <Review key={item.id} item={item} result={detail.results[item.id]} number={String(item.number)} />)}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap gap-2">
        <Link href="/" className="btn">
          <T uz={"Bugungi reja"} en={"Today's plan"} />
        </Link>
        <button type="button" className="btn" onClick={onAgain}>
          <RotateCcw className="size-4" aria-hidden />{" "}<T uz={"Boshqa variantni topshirish"} en={"Take another version"} />
        </button>
      </div>
    </div>
  );
}

export function DiagnosticView({ lessons }: { lessons: Lesson[] }) {
  const en = useEn();
  const progress = useProgress();
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState<Session | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [intro, setIntro] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    setSaved(readJson<Session>(SESSION));
    setReady(true);
  }, []);
  useFocusTime(session !== null);

  const items = useMemo(() => (session ? (diagnosticItems(session.form) ?? []) : []), [session]);
  useEffect(() => {
    for (const item of items) if (item.figure) new window.Image().src = figureUrl(item.figure);
  }, [items]);

  function store(next: Session | null) {
    setSession(next);
    writeItem(SESSION, JSON.stringify(next));
  }

  async function finish(last: Session) {
    setBusy(true);
    setError(false);
    try {
      const response = await fetch("/api/diagnostic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ form: last.form, answers: last.answers }),
      });
      if (!response.ok) throw new Error(String(response.status));
      const { results } = (await response.json()) as { results: Record<string, ExamItemResult> };
      writeItem(DETAIL, JSON.stringify({ form: last.form, results } satisfies Detail));
      recordActivity(Object.values(results).filter((row) => row.result !== "blank").length);
      recordDiagnostic(last.form, skillsOf(last.form, results));
      setSaved(null);
      setIntro(false);
      store(null);
      window.scrollTo({ top: 0 });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return <div className="mt-6 h-64" aria-hidden />;

  if (!session) {
    if (progress.diagnostic && !intro && !saved) return <Result lessons={lessons} onAgain={() => setIntro(true)} />;
    return (
      <div className="card mt-6 p-5 sm:p-6">
        <p className="prose-text">
          <T uz={"Kasrdan geometriyagacha 15 ta savol, har mavzudan bittadan. Natijada qaysi darsdan boshlash kerakligi chiqadi."} en={"15 questions from fractions to geometry, one per topic. The result shows which lesson to start with."} />
        </p>
        <ul className="mt-4 list-disc space-y-1.5 pl-5 leading-relaxed text-ink">
          <li><T uz={"Taxminan 20 daqiqa. Vaqt cheklanmagan."} en={"About 20 minutes. No time limit."} /></li>
          <li><T uz={"Bilmasangiz, «Bilmayman» ni bosing. Taxmin qilmang: tavsiya shunda aniqroq bo'ladi."} en={"If you don't know, press “I don't know”. Don't guess: the advice is more accurate that way."} /></li>
          <li><T uz={"Yarmida to'xtasangiz, javoblar shu qurilmada saqlanadi."} en={"If you stop halfway, your answers are saved on this device."} /></li>
        </ul>
        <div className="mt-5 flex flex-wrap gap-2">
          {saved && (
            <button type="button" className="btn-primary h-11 px-4 text-base" onClick={() => store(saved)}>
              <T uz={"Davom ettirish ("} en={"Continue ("} />{saved.index + 1}/15)
            </button>
          )}
          <button
            type="button"
            className={`${saved ? "btn" : "btn-primary"} h-11 px-4 text-base`}
            onClick={() => store({ form: nextForm(progress.diagnostic?.form), index: 0, answers: {} })}
          >
            {saved ? <T uz={"Boshidan"} en={"Start over"} /> : <T uz={"Boshlash"} en={"Start"} />}
          </button>
          {progress.diagnostic && (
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

  const item = items[session.index];
  const value = session.answers[item.id] ?? "";
  const isLast = session.index === items.length - 1;
  const answer = (text: string) => store({ ...session, answers: { ...session.answers, [item.id]: text } });
  const forward = (answers: Record<string, string>) => {
    const next = { ...session, answers, index: Math.min(session.index + 1, items.length - 1) };
    store(next);
    if (isLast) void finish(next);
    else window.scrollTo({ top: 0, behavior: "instant" });
  };

  return (
    <div className="mt-5">
      <div className="flex items-center gap-3">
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
          <T uz={"Yuborib bo'lmadi. Internetni tekshirib, qayta bosing. Javoblaringiz saqlangan."} en={"Could not send. Check the internet and press again. Your answers are saved."} />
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
          {busy ? <T uz={"Tekshirilmoqda…"} en={"Checking…"} /> : isLast ? <T uz={"Yakunlash"} en={"Finish"} /> : <T uz={"Keyingisi"} en={"Next"} />}
          {!isLast && <ArrowRight className="size-5" aria-hidden />}
        </button>
      </div>
    </div>
  );
}
