"use client";

import { useTitle } from "@/components/lesson-titles";
import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import { ArrowRight, Check, Eye, PartyPopper, SkipForward } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnswerBox } from "@/components/answer-box";
import { Prompt } from "@/components/text";
import { adaptiveStep, promote, startLevel, type AdaptiveState } from "@/lib/adaptive";
import { lessonMastery } from "@/lib/mastery";
import type { Verdict } from "@/lib/answer-check";
import type { BankItem } from "@/lib/guide";
import { mistakesOf, progressStore, useProgress, type Progress } from "@/lib/progress";
import { dayKey } from "@/lib/study";
import { useGate } from "@/lib/use-gate";

type IndexUnit = { code: string; titleUz: string; lessons: { code: string; titleUz: string }[] };
type Level = "all" | "oson" | "orta" | "sat" | "adaptive";
type QueueItem = { code: string; item: BankItem };

const MISTAKES = "xato";
const LEVEL_OPTIONS: { id: Level; label: React.ReactNode }[] = [
  { id: "adaptive", label: <T uz="Moslashuvchan" en="Adaptive" /> },
  { id: "all", label: <T uz="Hammasi" en="All" /> },
  { id: "oson", label: <T uz="Oson" en="Easy" /> },
  { id: "orta", label: <T uz="O'rta" en="Medium" /> },
  { id: "sat", label: "SAT" },
];
const LEVEL_LABEL: Record<string, React.ReactNode> = { oson: <T uz="Oson" en="Easy" />, orta: <T uz="O'rta" en="Medium" />, sat: "SAT" };

/** Fetch each lesson's bank prompts once per page view. */
function useBanks(codes: string[]) {
  const [banks, setBanks] = useState<Record<string, BankItem[]>>({});
  const [failed, setFailed] = useState(false);
  const key = codes.join(",");
  useEffect(() => {
    let alive = true;
    const missing = key ? key.split(",").filter((code) => !(code in banks)) : [];
    if (!missing.length) return;
    Promise.all(
      missing.map(async (code) => {
        const response = await fetch(`/api/bank?code=${encodeURIComponent(code)}`);
        if (!response.ok) throw new Error(String(response.status));
        const data = (await response.json()) as { bank: BankItem[] };
        return [code, data.bank] as const;
      }),
    )
      .then((rows) => alive && setBanks((previous) => ({ ...previous, ...Object.fromEntries(rows) })))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
    // banks is read only to skip lessons already loaded
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { banks, failed };
}

/** Build the queue once per choice of source and level, so solved items do not vanish mid-session. */
function buildQueue(source: string, level: Level, openOnly: boolean, banks: Record<string, BankItem[]>, progress: Progress): QueueItem[] | null {
  if (source === MISTAKES) {
    const rows = mistakesOf(progress);
    const out: QueueItem[] = [];
    for (const row of rows) {
      const bank = banks[row.code];
      if (!bank) return null;
      const item = bank.find((entry) => entry.id === row.id);
      if (item && (level === "all" || level === "adaptive" || item.level === level)) out.push({ code: row.code, item });
    }
    return out.sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }) || a.item.id.localeCompare(b.item.id));
  }
  const bank = banks[source];
  if (!bank) return null;
  const results = progress.bank[source] ?? {};
  return bank
    .filter((item) => (level === "all" || level === "adaptive" || item.level === level) && (!openOnly || results[item.id] !== "ok"))
    .map((item) => ({ code: source, item }));
}

export function PracticeView({ units }: { units: IndexUnit[] }) {
  const en = useEn();
  const titleOf = useTitle();
  const router = useRouter();
  const params = useSearchParams();
  const progress = useProgress();
  const allCodes = useMemo(() => units.flatMap((unit) => unit.lessons.map((lesson) => lesson.code)), [units]);
  const titles = useMemo(
    () => Object.fromEntries(units.flatMap((unit) => unit.lessons.map((lesson) => [lesson.code, lesson.titleUz]))),
    [units],
  );

  const requested = params.get("dars") ?? (params.get("rejim") === MISTAKES ? MISTAKES : null);
  const { current: gated, locked } = useGate();
  const fallback = gated ?? (progress.last && titles[progress.last] ? progress.last : allCodes[0]);
  const source = requested === MISTAKES || (requested && titles[requested] && !locked(requested)) ? requested : fallback;
  const [level, setLevel] = useState<Level>(() => (params.get("daraja") === "moslashuvchan" ? "adaptive" : "all"));
  // The tab bar's shortcut can ask for adaptive practice while this page is already open.
  const asked = params.get("daraja") === "moslashuvchan";
  useEffect(() => {
    if (asked) setLevel("adaptive");
  }, [asked]);
  const [adaptive, setAdaptive] = useState<AdaptiveState>({ level: "oson", run: 0 });
  const countedFirstTry = useRef<string | null>(null);
  const [openOnly, setOpenOnly] = useState(true);

  const mistakeCount = useMemo(() => mistakesOf(progress).length, [progress]);
  const neededCodes = useMemo(
    () => (source === MISTAKES ? [...new Set(mistakesOf(progressStore.get()).map((row) => row.code))] : [source]),
    [source],
  );
  const { banks, failed } = useBanks(neededCodes);

  const [queue, setQueue] = useState<QueueItem[] | null>(null);
  const [position, setPosition] = useState(0);
  const [session, setSession] = useState({ correct: 0, wrong: 0 });
  const [answered, setAnswered] = useState(false);
  const nextButton = useRef<HTMLButtonElement>(null);

  // Rebuild the queue when the choice changes or the banks arrive. Progress is read once, not tracked.
  const banksReady = neededCodes.every((code) => code in banks);
  useEffect(() => {
    if (!banksReady) return;
    const built = buildQueue(source, level, openOnly, banks, progressStore.get());
    if (built && level === "adaptive" && source !== MISTAKES) {
      // Start where this student is not yet comfortable, then follow their answers.
      const start = startLevel(lessonMastery(progressStore.get(), source, dayKey(Date.now())));
      setAdaptive({ level: start, run: 0 });
      setQueue(promote(built.map((row) => ({ ...row, id: row.item.id })), start));
    } else setQueue(built);
    countedFirstTry.current = null;
    setPosition(0);
    setAnswered(false);
  }, [source, level, openOnly, banksReady, banks]);

  function choose(next: string) {
    const query = next === MISTAKES ? `rejim=${MISTAKES}` : `dars=${encodeURIComponent(next)}`;
    router.replace(`/mashq?${query}`, { scroll: false });
  }

  function onResult(verdict: Verdict) {
    // Only the first try of each question moves the adaptive level.
    if (level === "adaptive" && queue?.[position] && countedFirstTry.current !== queue[position].item.id && verdict.result !== "format") {
      countedFirstTry.current = queue[position].item.id;
      setAdaptive((previous) => adaptiveStep(previous, verdict.result === "correct"));
    }
    if (verdict.result === "correct") {
      setSession((previous) => ({ ...previous, correct: previous.correct + 1 }));
      setAnswered(true);
      requestAnimationFrame(() => nextButton.current?.focus());
    } else if (verdict.result === "incorrect") {
      setSession((previous) => ({ ...previous, wrong: previous.wrong + 1 }));
    }
  }

  function advance() {
    if (level === "adaptive" && queue) {
      const rest = promote(queue.slice(position + 1).map((row) => ({ ...row, id: row.item.id })), adaptive.level);
      setQueue([...queue.slice(0, position + 1), ...rest]);
    }
    setPosition((previous) => previous + 1);
    setAnswered(false);
  }

  const current = queue?.[position];
  const status = current ? progress.bank[current.code]?.[current.item.id] : undefined;
  const total = queue?.length ?? 0;

  return (
    <div className="mt-6">
      <div className="no-print card space-y-3 p-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold text-heading"><T uz={"Qaysi savollar"} en={"Which questions"} /></span>
          <select
            value={source}
            onChange={(event) => choose(event.target.value)}
            className="h-10 rounded-md border border-line bg-surface px-2 text-ink"
          >
            <option value={MISTAKES}>{en ? "My mistakes" : "Xatolarim"} ({mistakeCount})</option>
            {units.map((unit) => (
              <optgroup key={unit.code} label={(en ? `Unit ${unit.code} · ${titleOf("u" + unit.code, unit.titleUz)}` : `${unit.code}-bo'lim · ${unit.titleUz}`)}>
                {unit.lessons.map((lesson) => (
                  <option key={lesson.code} value={lesson.code} disabled={locked(lesson.code)}>
                    {lesson.code}. {titleOf(lesson.code, lesson.titleUz)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-brand">
            <span>
            <T uz={"Daraja:"} en={"Level:"} />{" "}{LEVEL_OPTIONS.find((option) => option.id === level)?.label}
            {openOnly && source !== MISTAKES ? <T uz={" · faqat yechilmaganlar"} en={" · unsolved only"} /> : ""}
            </span>
          </summary>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1" role="group" aria-label={(en ? "Level" : "Daraja")}>
            {LEVEL_OPTIONS.filter((option) => option.id !== "adaptive" || source !== MISTAKES).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setLevel(option.id)}
                aria-pressed={level === option.id}
                className={`rounded-md border px-2.5 py-1 text-sm ${
                  level === option.id ? "border-selected bg-selected text-on-selected" : "border-line bg-surface text-ink hover:bg-hover"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          {level === "adaptive" && source !== MISTAKES && (
            <span className="text-sm text-ink-muted" aria-live="polite">
              <T uz={"Hozirgi daraja:"} en={"Current level:"} />{" "}<span className="font-semibold text-heading">{LEVEL_LABEL[adaptive.level]}</span>
            </span>
          )}
          {source !== MISTAKES && (
            <label className="ml-auto inline-flex items-center gap-2 text-sm text-ink">
              <input type="checkbox" checked={openOnly} onChange={(event) => setOpenOnly(event.target.checked)} className="size-4 accent-brand" />
              <T uz={"Faqat yechilmaganlar"} en={"Unsolved only"} />
            </label>
          )}
        </div>
        </details>
      </div>

      {failed ? (
        <p className="card mt-6 p-6 text-center text-bad"><T uz={"Savollarni yuklab bo'lmadi. Internetni tekshirib, sahifani yangilang."} en={"Could not load the questions. Check the internet and reload the page."} /></p>
      ) : queue === null ? (
        <p className="mt-8 text-center text-ink-muted"><T uz={"Yuklanmoqda…"} en={"Loading…"} /></p>
      ) : !current ? (
        <div className="card mt-6 p-8 text-center">
          <PartyPopper className="mx-auto size-10 text-brand" aria-hidden />
          <p className="mt-3 font-serif text-2xl text-heading">
            {total === 0 ? (source === MISTAKES ? <T uz={"Xatolar ro'yxati bo'sh"} en={"No mistakes to review"} /> : <T uz={"Bu tanlovda savol qolmadi"} en={"No questions left in this selection"} />) : <T uz={"Barakalla, hammasi tugadi!"} en={"Well done, you finished them all!"} />}
          </p>
          {session.correct + session.wrong > 0 && (
            <p className="mt-2 text-ink-muted">
              <T uz={"Shu safar:"} en={"This time:"} />{" "}{session.correct}{" "}<T uz={"ta to'g'ri,"} en={"correct,"} />{" "}{session.wrong}{" "}<T uz={"ta xato urinish."} en={"wrong tries."} />
            </p>
          )}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {source !== MISTAKES && mistakeCount > 0 && (
              <button type="button" className="btn-primary" onClick={() => choose(MISTAKES)}>
                <T uz={"Xatolarimni ishlash ("} en={"Work on my mistakes ("} />{mistakeCount})
              </button>
            )}
            <Link href="/natijam" className="btn">
              <T uz={"Natijalarim"} en={"My results"} />
            </Link>
            {source !== MISTAKES && (
              <Link href={`/dars/${source}`} className="btn">
                {source}-darsga qaytish
              </Link>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="mt-6 flex items-center gap-3 text-sm">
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

          <article className="card mt-3 p-5">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wide">
              <Link href={`/dars/${current.code}#bank`} className="text-brand hover:underline">
                <T uz={"Dars"} en={"Lesson"} />{" "}{current.code} · #{current.item.id}
              </Link>
              <span className="chip py-0">{LEVEL_LABEL[current.item.level] ?? current.item.level}</span>
              {status === "ok" && (
                <span className="ml-auto inline-flex items-center gap-1 text-good">
                  <Check className="size-3.5" aria-hidden />{" "}<T uz={"yechilgan"} en={"solved"} />
                </span>
              )}
              {status === "seen" && (
                <span className="ml-auto inline-flex items-center gap-1 text-warn">
                  <Eye className="size-3.5" aria-hidden />{" "}<T uz={"yechim ko'rilgan"} en={"solution viewed"} />
                </span>
              )}
            </div>
            <p className="mb-1 text-xs text-ink-muted">{titleOf(current.code, titles[current.code])}</p>
            <div className="text-lg">
              <Prompt en={current.item.promptEn} uz={current.item.promptUz} />
            </div>
            <AnswerBox code={current.code} id={current.item.id} autoFocus onResult={onResult} />
            <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
              {answered ? (
                <button ref={nextButton} type="button" className="btn-primary" onClick={advance}>
                  <T uz={"Keyingi savol"} en={"Next question"} />{" "}<ArrowRight className="size-4" aria-hidden />
                </button>
              ) : (
                <button type="button" className="btn" onClick={advance}>
                  <SkipForward className="size-4" aria-hidden />{" "}<T uz={"O'tkazib yuborish"} en={"Skip"} />
                </button>
              )}
            </div>
          </article>
        </>
      )}
    </div>
  );
}
