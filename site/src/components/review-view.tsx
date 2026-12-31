"use client";

import { useTitle } from "@/components/lesson-titles";
import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import { ArrowRight, CalendarCheck, Check, SkipForward } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AnswerBox } from "@/components/answer-box";
import { SatQuestion, type SatItem } from "@/components/sat-question";
import { Prompt } from "@/components/text";
import type { Verdict } from "@/lib/answer-check";
import type { BankItem } from "@/lib/guide";
import { progressStore } from "@/lib/progress";
import { REVIEW_DAYS, dayKey, dueReviews, parseReviewKey } from "@/lib/study";

type Card = { key: string; step: number } & ({ kind: "bank"; code: string; item: BankItem } | { kind: "sat"; item: SatItem });

const STEP_LABEL = (step: number) => `${step + 1}-takrorlash · ${REVIEW_DAYS[step]} kunlik oraliq`;

/** Today's spaced review: lesson bank and SAT-style questions that are due, one at a time. */
export function ReviewView({ titles, topics }: { titles: Record<string, string>; topics: Record<string, string> }) {
  const titleOf = useTitle();
  const en = useEn();
  const [cards, setCards] = useState<Card[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [position, setPosition] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [session, setSession] = useState({ correct: 0, wrong: 0 });
  const [upcoming, setUpcoming] = useState(0);

  // Snapshot what is due when the page opens, so answered cards do not vanish mid-session.
  useEffect(() => {
    let alive = true;
    const progress = progressStore.get();
    const today = dayKey(Date.now());
    const keys = dueReviews(progress.review, today);
    setUpcoming(Object.keys(progress.review).length - keys.length);
    const parsed = keys.map((key) => ({ key, step: progress.review[key].step, ref: parseReviewKey(key) }));
    const lessons = [...new Set(parsed.flatMap((row) => (row.ref?.kind === "bank" && titles[row.ref.code] ? [row.ref.code] : [])))];
    const satIds = parsed.flatMap((row) => (row.ref?.kind === "sat" ? [row.ref.id] : []));
    Promise.all([
      Promise.all(
        lessons.map(async (code) => {
          const response = await fetch(`/api/bank?code=${encodeURIComponent(code)}`);
          if (!response.ok) throw new Error(String(response.status));
          return [code, ((await response.json()) as { bank: BankItem[] }).bank] as const;
        }),
      ),
      satIds.length
        ? fetch(`/api/sat?ids=${encodeURIComponent(satIds.join(","))}`).then(async (response) => {
            if (!response.ok) throw new Error(String(response.status));
            return ((await response.json()) as { items: SatItem[] }).items;
          })
        : Promise.resolve([] as SatItem[]),
    ])
      .then(([banks, satItems]) => {
        if (!alive) return;
        const bankBy = Object.fromEntries(banks);
        const satBy = Object.fromEntries(satItems.map((item) => [item.id, item]));
        const out: Card[] = [];
        for (const row of parsed) {
          if (row.ref?.kind === "bank") {
            const item = bankBy[row.ref.code]?.find((entry) => entry.id === row.ref!.id);
            if (item) out.push({ key: row.key, step: row.step, kind: "bank", code: row.ref.code, item });
          } else if (row.ref?.kind === "sat" && satBy[row.ref.id]) {
            out.push({ key: row.key, step: row.step, kind: "sat", item: satBy[row.ref.id] });
          }
        }
        setCards(out);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [titles]);

  const advance = useCallback(() => {
    setPosition((previous) => previous + 1);
    setAnswered(false);
  }, []);
  const onSat = useCallback(
    (correct: boolean) =>
      setSession((previous) => (correct ? { ...previous, correct: previous.correct + 1 } : { ...previous, wrong: previous.wrong + 1 })),
    [],
  );
  const onBank = useCallback((verdict: Verdict) => {
    if (verdict.result === "correct") {
      setSession((previous) => ({ ...previous, correct: previous.correct + 1 }));
      setAnswered(true);
    } else if (verdict.result === "incorrect") setSession((previous) => ({ ...previous, wrong: previous.wrong + 1 }));
  }, []);

  const card = cards?.[position];
  const total = cards?.length ?? 0;
  const header = useMemo(
    () =>
      card && (
        <span className="ml-auto text-ink-muted">{STEP_LABEL(card.step)}</span>
      ),
    [card],
  );

  if (failed) return <p className="card mt-6 p-6 text-center text-bad"><T uz={"Savollarni yuklab bo'lmadi. Internetni tekshirib, sahifani yangilang."} en={"Could not load the questions. Check the internet and reload the page."} /></p>;
  if (cards === null) return <p className="mt-8 text-center text-ink-muted"><T uz={"Yuklanmoqda…"} en={"Loading…"} /></p>;

  if (!card) {
    return (
      <div className="card mt-6 p-8 text-center">
        <CalendarCheck className="mx-auto size-10 text-brand" aria-hidden />
        <p className="mt-3 font-serif text-2xl text-heading">{total ? <T uz={"Bugungi takrorlash tugadi!"} en={"Today's review is done!"} /> : <T uz={"Bugun takrorlash yo'q"} en={"Nothing to review today"} />}</p>
        <p className="mt-2 text-ink-muted">
          {session.correct + session.wrong > 0 && <T uz={`Shu safar: ${session.correct} ta to'g'ri, ${session.wrong} ta xato. `} en={`This time: ${session.correct} correct, ${session.wrong} wrong. `} />}
          {upcoming > 0 ? <T uz={`Yana ${upcoming} ta savol keyingi kunlarda qaytadi.`} en={`${upcoming} more questions return in the coming days.`} /> : <T uz={"Xato qilingan savollar ertasi kuni shu yerga keladi."} en={"Questions you miss come here the next day."} />}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Link href="/mashq/sat" className="btn-primary">
            <T uz={"SAT savollari"} en={"SAT questions"} />
          </Link>
          <Link href="/mashq" className="btn">
            <T uz={"Dars savollari"} en={"Lesson questions"} />
          </Link>
          <Link href="/natijam" className="btn">
            <T uz={"Natijalarim"} en={"My results"} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div className="flex items-center gap-3 text-sm">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-hover" aria-hidden>
          <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${(position / total) * 100}%` }} />
        </div>
        <span className="font-semibold tabular-nums text-ink">
          {position + 1}/{total}
        </span>
        <span className="inline-flex items-center gap-1 text-good tabular-nums" title={(en ? "Correct this time" : "Shu safar to'g'ri")}>
          <Check className="size-4" aria-hidden /> {session.correct}
        </span>
      </div>

      {card.kind === "sat" ? (
        <SatQuestion key={card.key} item={card.item} label={(en ? `SAT · ${topics[card.item.topic] ?? card.item.topic}` : `SAT · ${topics[card.item.topic] ?? card.item.topic}`)} badge={header} onChecked={onSat} onNext={advance} />
      ) : (
        <article key={card.key} className="card mt-3 p-5">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
            <Link href={`/dars/${card.code}#bank`} className="text-brand hover:underline">
              <T uz={"Dars"} en={"Lesson"} />{" "}{card.code} · #{card.item.id}
            </Link>
            {header}
          </div>
          <p className="mb-1 text-xs text-ink-muted">{titleOf(card.code, titles[card.code])}</p>
          <div className="text-lg">
            <Prompt en={card.item.promptEn} uz={card.item.promptUz} />
          </div>
          <AnswerBox code={card.code} id={card.item.id} autoFocus onResult={onBank} />
          <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
            {answered ? (
              <button type="button" className="btn-primary" onClick={advance}>
                <T uz={"Keyingi savol"} en={"Next question"} />{" "}<ArrowRight className="size-4" aria-hidden />
              </button>
            ) : (
              <button type="button" className="btn" onClick={advance}>
                <SkipForward className="size-4" aria-hidden />{" "}<T uz={"O'tkazib yuborish"} en={"Skip"} />
              </button>
            )}
          </div>
        </article>
      )}
    </div>
  );
}
