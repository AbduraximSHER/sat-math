"use client";

import { Check, ChevronDown, Eye, Minus, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ExamFigure } from "@/components/exam-figure";
import { M, Prompt } from "@/components/text";
import { exams, findForm, secondModule, type Domain, type ExamItem } from "@/lib/exam";
import type { ExamAttempt, ExamItemResult } from "@/lib/exam-history";
import { sameAnswer } from "@/lib/exam-retry";
import { clockText, PACE_SECONDS, timeSummary, type TimeSummary } from "@/lib/exam-time";
import { ScoreTarget } from "@/components/score-target";

type Filter = "all" | "wrong";

function Mark({ result }: { result: ExamItemResult["result"] }) {
  if (result === "correct") return <Check className="size-4 text-good" aria-label="to'g'ri" />;
  if (result === "blank") return <Minus className="size-4 text-warn" aria-label="bo'sh" />;
  return <X className="size-4 text-bad" aria-label="xato" />;
}

function givenText(item: ExamItem, given: string): string {
  if (!given.trim()) return "—";
  if (item.type !== "mc") return given.trim();
  const choice = item.choices?.find((row) => row.letter === given);
  return choice ? `${choice.letter}) ${choice.en}` : given;
}

/** Before the answer shows, a missed question can be tried once more. */
function Retry({ item, answer, onDone }: { item: ExamItem; answer: string; onDone: (verdict: boolean | null) => void }) {
  const [given, setGiven] = useState("");
  return (
    <div className="mt-3 rounded-lg border border-line-brand bg-say-bg p-3">
      <p className="text-sm font-semibold text-heading">Javobni ko&apos;rishdan oldin yana bir bor yechib ko&apos;ring</p>
      {item.type === "mc" && item.choices ? (
        <div className="mt-2 grid gap-1.5 sm:grid-cols-2" role="radiogroup" aria-label="Javob variantlari">
          {item.choices.map((choice) => (
            <button
              key={choice.letter}
              type="button"
              role="radio"
              aria-checked={given === choice.letter}
              onClick={() => setGiven(choice.letter)}
              className={`flex items-start gap-2 rounded-md border px-2.5 py-1.5 text-left text-sm ${
                given === choice.letter ? "border-selected bg-hover" : "border-line bg-surface hover:bg-hover"
              }`}
            >
              <span className="font-bold">{choice.letter})</span> <M>{choice.en}</M>
            </button>
          ))}
        </div>
      ) : (
        <input
          value={given}
          onChange={(event) => setGiven(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && given.trim()) onDone(sameAnswer(item, given, answer));
          }}
          inputMode="text"
          aria-label="Javobingiz"
          placeholder="Javobingiz"
          className="mt-2 h-10 w-48 rounded-md border border-line bg-surface px-3 text-base"
        />
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-primary h-9 px-3 text-sm" disabled={!given.trim()} onClick={() => onDone(sameAnswer(item, given, answer))}>
          Tekshirish
        </button>
        <button type="button" className="btn h-9 px-3 text-sm" onClick={() => onDone(null)}>
          <Eye className="size-4" aria-hidden /> Javobni ko&apos;rsatish
        </button>
      </div>
    </div>
  );
}

export function Review({ item, result, number, seconds }: { item: ExamItem; result: ExamItemResult; number: string; seconds?: number }) {
  const [open, setOpen] = useState(false);
  // null: not tried again yet; "shown": answer revealed without a second try; true/false: the second try.
  const [retry, setRetry] = useState<boolean | "shown" | null>(result.result === "correct" ? "shown" : null);
  return (
    <li className="rounded-lg border border-line bg-surface">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} className="flex w-full items-center gap-3 px-3 py-2.5 text-left">
        <Mark result={result.result} />
        <span className="w-7 shrink-0 text-right text-sm font-semibold tabular-nums text-heading">{number}</span>
        <span className="min-w-0 flex-1 truncate text-sm text-ink-muted">{item.promptUz}</span>
        {seconds ? (
          <span className={`shrink-0 text-xs tabular-nums ${seconds >= PACE_SECONDS * 1.5 ? "font-semibold text-warn" : "text-ink-muted"}`} title="Shu savolga ketgan vaqt">
            {clockText(seconds)}
          </span>
        ) : null}
        <ChevronDown className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && (
        <div className="border-t border-line px-3 py-3">
          <ExamFigure item={item} className="mb-3" />
          <Prompt en={item.promptEn} uz={item.promptUz} />
          {item.choices && item.choices.length > 0 && (
            <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
              {item.choices.map((choice) => (
                <li key={choice.letter}>
                  <span className="font-semibold">{choice.letter})</span> <M>{choice.en}</M>
                </li>
              ))}
            </ul>
          )}
          {retry === null ? (
            <Retry item={item} answer={result.answer} onDone={(verdict) => setRetry(verdict === null ? "shown" : verdict)} />
          ) : (
            <>
              {retry !== "shown" && (
                <p className={`mt-3 text-sm font-semibold ${retry ? "text-good" : "text-bad"}`}>
                  {retry ? "Ikkinchi urinishda to'g'ri! Yechimni baribir o'qib chiqing." : "Bu safar ham xato. Yechimni diqqat bilan o'qing."}
                </p>
              )}
              <p className="mt-3 text-sm">
                <span className="text-ink-muted">Testdagi javobingiz: </span>
                <span className={result.result === "correct" ? "font-semibold text-good" : "font-semibold text-bad"}>
                  <M>{givenText(item, result.given)}</M>
                </span>
              </p>
              <div className="mt-2 rounded-lg border border-gold/30 bg-key-bg p-3">
                <p className="font-semibold text-heading">
                  <span className="mr-1.5 text-xs font-bold tracking-widest text-gold">JAVOB</span>
                  <M>{result.answer}</M>
                </p>
                <p lang="uz" className="lang-uz mt-1 text-[0.95rem] leading-relaxed text-uz">
                  <M>{result.solutionUz}</M>
                </p>
                <p lang="en" className="lang-en mt-1 text-[0.95rem] leading-relaxed">
                  <M>{result.solutionEn}</M>
                </p>
              </div>
              <Link href={`/dars/${item.skill}`} className="mt-2 inline-block text-sm font-semibold text-brand hover:underline">
                {item.skill}-darsni takrorlash →
              </Link>
            </>
          )}
        </div>
      )}
    </li>
  );
}

/** Where the minutes went, and what to change next time. */
function TimeReport({ summary, label }: { summary: TimeSummary; label: (id: string) => string | null }) {
  const { average, averageCorrect, averageMissed, slowest, rushed } = summary;
  const tiles = [
    { name: "O'rtacha", value: average },
    { name: "To'g'ri javoblarda", value: averageCorrect },
    { name: "Xato va bo'shlarda", value: averageMissed },
  ];
  return (
    <section className="card p-5">
      <h2 className="font-serif text-xl text-heading">Vaqt</h2>
      <p className="mt-1 text-sm text-ink-muted">Bir savolga ketgan vaqt. SAT sur&apos;ati: savoliga {clockText(PACE_SECONDS)}.</p>
      <dl className="mt-3 grid grid-cols-3 gap-2">
        {tiles.map((tile) => (
          <div key={tile.name} className="flex flex-col rounded-lg bg-surface-2 px-3 py-2">
            <dt className="order-2 text-xs leading-snug text-ink-muted">{tile.name}</dt>
            <dd className="order-1 font-serif text-2xl tabular-nums text-heading">{tile.value === null ? "—" : clockText(tile.value)}</dd>
          </div>
        ))}
      </dl>
      {slowest.length > 0 && (
        <div className="mt-4 text-sm">
          <p className="font-semibold text-heading">Eng ko&apos;p vaqt olgan savollar</p>
          <ul className="mt-1.5 space-y-1">
            {slowest.map((row) => (
              <li key={row.id} className="flex items-center gap-2">
                <Mark result={row.correct ? "correct" : "incorrect"} />
                <span className="text-ink">{label(row.id)}</span>
                <span className="ml-auto font-semibold tabular-nums text-warn">{clockText(row.seconds)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 leading-relaxed text-ink-muted">Savol 2 daqiqada yechilmasa, belgilab qo&apos;ying va oxirida qayting.</p>
        </div>
      )}
      {rushed > 0 && (
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          {rushed} ta xato javob 20 soniyadan tez berilgan. Bunday savollarda shartni ikki marta o&apos;qing.
        </p>
      )}
    </section>
  );
}

/** Score, domain breakdown and a question-by-question review of one finished test. */
export function ExamResults({ attempt }: { attempt: ExamAttempt }) {
  const form = findForm(attempt.form);
  const [filter, setFilter] = useState<Filter>("wrong");
  const second = secondModule(attempt.route);

  const weakest = useMemo(
    () =>
      Object.entries(attempt.skills)
        .filter(([, tally]) => tally.correct < tally.total)
        .sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total || b[1].total - a[1].total)
        .slice(0, 5),
    [attempt.skills],
  );

  const time = useMemo(() => timeSummary(attempt.times, attempt.results), [attempt.times, attempt.results]);

  if (!form) return null;
  const modules: [string, ExamItem[]][] = [
    ["1-modul", form.modules.m1],
    [`2-modul (${attempt.route === "hard" ? "qiyinroq" : "osonroq"})`, form.modules[second]],
  ];
  const wrongCount = Object.values(attempt.results).filter((row) => row.result !== "correct").length;
  const minutes = Math.round(attempt.seconds / 60);

  return (
    <div className="mt-6 space-y-6">
      <section className="card p-6 text-center">
        <p className="text-sm font-bold tracking-wide text-brand">TAXMINIY SAT MATH BALL</p>
        <p className="mt-1 font-serif text-6xl tabular-nums text-heading">{attempt.score.point}</p>
        <p className="mt-1 text-ink-muted">
          oraliq {attempt.score.low}–{attempt.score.high} · 44 dan {attempt.score.raw} ta to&apos;g&apos;ri · {minutes} daqiqa
        </p>
        <ScoreTarget score={attempt.score.point} className="mt-3 justify-center" />
        <div className="mx-auto mt-4 grid max-w-md grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg bg-surface-2 p-3">
            <p className="text-ink-muted">1-modul</p>
            <p className="font-serif text-2xl tabular-nums text-heading">{attempt.m1Correct}/22</p>
          </div>
          <div className="rounded-lg bg-surface-2 p-3">
            <p className="text-ink-muted">2-modul · {attempt.route === "hard" ? "qiyinroq" : "osonroq"}</p>
            <p className="font-serif text-2xl tabular-nums text-heading">{attempt.m2Correct}/22</p>
          </div>
        </div>
        {attempt.route === "easy" && (
          <p className="mx-auto mt-3 max-w-lg text-sm text-ink-muted">
            1-modulda {exams.hardThreshold} tadan kam to&apos;g&apos;ri javob bo&apos;lgani uchun osonroq 2-modul chiqdi. Haqiqiy SAT&apos;da ham bu
            holda ball taxminan 600 dan oshmaydi: avval 1-modulni mustahkamlang.
          </p>
        )}
        <p className="mx-auto mt-3 max-w-lg text-xs text-ink-muted">
          Ball taxminiy: College Board aniq jadvalini e&apos;lon qilmaydi, haqiqiy testda har savol o&apos;z og&apos;irligiga ega.
        </p>
      </section>

      <section className="card p-5">
        <h2 className="font-serif text-xl text-heading">Bo&apos;limlar bo&apos;yicha</h2>
        <ul className="mt-3 space-y-3">
          {(Object.keys(exams.domains) as Domain[]).map((domain) => {
            const tally = attempt.domains[domain] ?? { correct: 0, total: 0 };
            const share = tally.total ? tally.correct / tally.total : 0;
            return (
              <li key={domain}>
                <div className="flex justify-between text-sm">
                  <span className="font-semibold text-heading">{exams.domains[domain].uz}</span>
                  <span className="tabular-nums text-ink-muted">
                    {tally.correct}/{tally.total}
                  </span>
                </div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-hover">
                  <div
                    className={`h-full rounded-full ${share >= 0.8 ? "bg-good" : share >= 0.5 ? "bg-warn" : "bg-bad"}`}
                    style={{ width: `${share * 100}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
        {weakest.length > 0 && (
          <div className="mt-5 border-t border-line pt-4">
            <p className="text-sm font-semibold text-heading">Birinchi navbatda takrorlang</p>
            <ul className="mt-2 space-y-1.5">
              {weakest.map(([skill, tally]) => (
                <li key={skill} className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="w-28 font-semibold tabular-nums text-heading">
                    {skill}-dars · {tally.correct}/{tally.total}
                  </span>
                  <Link href={`/dars/${skill}`} className="chip hover:border-brand">
                    Dars
                  </Link>
                  <Link href={`/mashq?dars=${skill}`} className="chip hover:border-brand">
                    Dars savollari
                  </Link>
                  <Link href={`/mashq/sat?dars=${skill}`} className="chip hover:border-brand">
                    SAT uslubida
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {time && (
        <TimeReport
          summary={time}
          label={(id) => {
            const index = modules.findIndex(([, items]) => items.some((item) => item.id === id));
            const item = modules[index]?.[1].find((row) => row.id === id);
            return item ? `${index + 1}-modul, ${item.number}-savol · ${item.skill}-dars` : null;
          }}
        />
      )}

      <section>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-serif text-xl text-heading">Savollar tahlili</h2>
          <div className="ml-auto flex gap-1" role="group" aria-label="Filtr">
            {(
              [
                ["wrong", `Xato va bo'sh (${wrongCount})`],
                ["all", "Hammasi"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                aria-pressed={filter === id}
                className={`rounded-md border px-2.5 py-1 text-sm ${
                  filter === id ? "border-selected bg-selected text-on-selected" : "border-line bg-surface text-ink hover:bg-hover"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {modules.map(([label, items]) => {
          const shown = items.filter((item) => attempt.results[item.id] && (filter === "all" || attempt.results[item.id].result !== "correct"));
          return (
            <div key={label} className="mt-4">
              <p className="mb-2 text-sm font-semibold text-ink-muted">{label}</p>
              {shown.length ? (
                <ul className="space-y-1.5">
                  {shown.map((item) => (
                    <Review key={item.id} item={item} result={attempt.results[item.id]} number={String(item.number)} seconds={attempt.times?.[item.id]} />
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-good">Bu modulda xato yo&apos;q.</p>
              )}
            </div>
          );
        })}
      </section>

      <div className="flex flex-wrap gap-2">
        <Link href="/test" className="btn-primary">
          <RotateCcw className="size-4" aria-hidden /> Boshqa variant
        </Link>
        <Link href="/natijam" className="btn">
          Natijalarim
        </Link>
      </div>
    </div>
  );
}
