"use client";

import { ArrowLeft, ArrowRight, Check, PartyPopper, Shuffle, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { M, Prompt } from "@/components/text";
import type { Choice } from "@/lib/guide";
import { progressStore, recordSatResult, useProgress, type Progress } from "@/lib/progress";

export type TopicInfo = { id: string; domain: string; en: string; uz: string; count: number };
export type DomainInfo = { id: string; uz: string; en: string };

type Item = {
  id: string;
  topic: string;
  domain: string;
  skill: string;
  level: number;
  promptEn: string;
  promptUz: string;
  choices: Choice[];
};
type Checked = { result: "correct" | "incorrect"; correct: string; answer: string; solutionEn: string; solutionUz: string };
type Level = 0 | 1 | 2 | 3;

const MISTAKES = "xato";
const LEVELS: { id: Level; label: string }[] = [
  { id: 0, label: "Hammasi" },
  { id: 1, label: "Oson" },
  { id: 2, label: "O'rta" },
  { id: 3, label: "Qiyin" },
];
const LEVEL_LABEL = ["", "Oson", "O'rta", "Qiyin"];

const solvedIn = (progress: Progress, topic: string) =>
  Object.entries(progress.sat).filter(([id, status]) => status === "ok" && id.startsWith(`${topic}-`)).length;

function shuffle<T>(rows: T[]): T[] {
  const out = [...rows];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The topic picker: every SAT question type, grouped by test domain, with this device's progress. */
function TopicGrid({ topics, domains }: { topics: TopicInfo[]; domains: DomainInfo[] }) {
  const progress = useProgress();
  const mistakes = Object.values(progress.sat).filter((status) => status === "no").length;
  return (
    <div className="mt-6 space-y-6">
      {mistakes > 0 && (
        <Link href={`/mashq/sat?rejim=${MISTAKES}`} className="card flex items-center gap-3 p-4 hover:border-brand">
          <span className="font-serif text-3xl tabular-nums text-bad">{mistakes}</span>
          <span>
            <span className="block font-semibold text-heading">SAT xatolarim</span>
            <span className="text-sm text-ink-muted">Noto&apos;g&apos;ri javob berilgan savollarni qayta yeching.</span>
          </span>
          <ArrowRight className="ml-auto size-4 text-ink-muted" aria-hidden />
        </Link>
      )}
      {domains.map((domain) => {
        const rows = topics.filter((topic) => topic.domain === domain.id);
        const total = rows.reduce((sum, topic) => sum + topic.count, 0);
        const solved = rows.reduce((sum, topic) => sum + solvedIn(progress, topic.id), 0);
        return (
          <section key={domain.id}>
            <div className="flex flex-wrap items-baseline gap-x-3">
              <h2 className="font-serif text-xl text-heading">{domain.uz}</h2>
              <span lang="en" className="text-sm text-ink-muted">
                {domain.en}
              </span>
              <Link href={`/mashq/sat?bolim=${domain.id}`} className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                <Shuffle className="size-3.5" aria-hidden /> Aralash ({solved}/{total})
              </Link>
            </div>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {rows.map((topic) => {
                const done = solvedIn(progress, topic.id);
                return (
                  <li key={topic.id}>
                    <Link href={`/mashq/sat?mavzu=${topic.id}`} className="card flex items-center gap-3 px-3 py-2.5 hover:border-brand">
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-heading">{topic.uz}</span>
                        <span lang="en" className="block truncate text-xs text-ink-muted">
                          {topic.en}
                        </span>
                      </span>
                      <span className={`text-sm tabular-nums ${done === topic.count ? "font-semibold text-good" : "text-ink-muted"}`}>
                        {done}/{topic.count}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function ChoiceButton({
  choice,
  picked,
  checked,
  onPick,
}: {
  choice: Choice;
  picked: boolean;
  checked: Checked | null;
  onPick: () => void;
}) {
  const isRight = checked?.correct === choice.letter;
  const isWrongPick = checked && picked && !isRight;
  const tone = isRight
    ? "border-good bg-good-bg"
    : isWrongPick
      ? "border-bad bg-bad-bg"
      : picked
        ? "border-selected bg-hover"
        : "border-line bg-surface hover:bg-hover";
  return (
    <button
      type="button"
      role="radio"
      aria-checked={picked}
      disabled={!!checked}
      onClick={onPick}
      className={`flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors disabled:cursor-default ${tone}`}
    >
      <span
        className={`grid size-7 shrink-0 place-items-center rounded-full border text-sm font-bold ${
          isRight ? "border-good bg-good text-paper" : isWrongPick ? "border-bad bg-bad text-paper" : picked ? "border-selected bg-selected text-on-selected" : "border-line text-ink"
        }`}
      >
        {isRight ? <Check className="size-4" aria-hidden /> : isWrongPick ? <X className="size-4" aria-hidden /> : choice.letter}
      </span>
      <span className="pt-0.5">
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
  );
}

/** One question at a time: pick A to D, check, read the solution, go on. */
function Drill({ source, title, topics }: { source: string; title: string; topics: TopicInfo[] }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [level, setLevel] = useState<Level>(0);
  const [openOnly, setOpenOnly] = useState(true);
  const [queue, setQueue] = useState<Item[]>([]);
  const [position, setPosition] = useState(0);
  const [picked, setPicked] = useState("");
  const [checked, setChecked] = useState<Checked | null>(null);
  const [busy, setBusy] = useState(false);
  const [session, setSession] = useState({ correct: 0, wrong: 0 });
  const nextButton = useRef<HTMLButtonElement>(null);
  const isMistakes = source === MISTAKES;
  const topicName = useMemo(() => Object.fromEntries(topics.map((topic) => [topic.id, topic.uz])), [topics]);

  useEffect(() => {
    let alive = true;
    setItems(null);
    setFailed(false);
    let query: string;
    if (isMistakes) {
      const ids = Object.entries(progressStore.get().sat)
        .filter(([, status]) => status === "no")
        .map(([id]) => id);
      query = `ids=${encodeURIComponent(ids.join(","))}`;
    } else query = source;
    fetch(`/api/sat?${query}`)
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<{ items: Item[] }>;
      })
      .then((data) => alive && setItems(data.items))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [source, isMistakes]);

  // Build the queue once per choice, so answered questions do not vanish mid-session.
  useEffect(() => {
    if (!items) return;
    const results = progressStore.get().sat;
    const rows = items.filter((item) => (level === 0 || item.level === level) && (isMistakes || !openOnly || results[item.id] !== "ok"));
    setQueue(source.startsWith("domain=") || isMistakes ? shuffle(rows) : rows.sort((a, b) => a.level - b.level));
    setPosition(0);
    setPicked("");
    setChecked(null);
  }, [items, level, openOnly, isMistakes, source]);

  const current = queue[position];

  const check = useCallback(async () => {
    if (!current || !picked || checked || busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/sat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: current.id, choice: picked }),
      });
      if (!response.ok) throw new Error(String(response.status));
      const verdict = (await response.json()) as Checked;
      setChecked(verdict);
      recordSatResult(current.id, verdict.result === "correct");
      setSession((previous) =>
        verdict.result === "correct" ? { ...previous, correct: previous.correct + 1 } : { ...previous, wrong: previous.wrong + 1 },
      );
      requestAnimationFrame(() => nextButton.current?.focus());
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }, [current, picked, checked, busy]);

  const advance = useCallback(() => {
    setPosition((previous) => previous + 1);
    setPicked("");
    setChecked(null);
  }, []);

  // Keyboard: A–D (or 1–4) to pick, Enter to check and then to go on.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, [role=dialog]")) return;
      const key = event.key.toUpperCase();
      const index = "ABCD".indexOf(key) >= 0 ? "ABCD".indexOf(key) : "1234".indexOf(key);
      if (index >= 0 && !checked && current) {
        setPicked(current.choices[index]?.letter ?? "");
        event.preventDefault();
      } else if (event.key === "Enter" && target.tagName !== "BUTTON") {
        if (checked) advance();
        else void check();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [checked, current, check, advance]);

  return (
    <div className="mt-6">
      <div className="card space-y-3 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/mashq/sat" className="btn h-8 px-2 text-sm">
            <ArrowLeft className="size-4" aria-hidden /> Mavzular
          </Link>
          <span className="font-semibold text-heading">{title}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1" role="group" aria-label="Daraja">
            {LEVELS.map((option) => (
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
          {!isMistakes && (
            <label className="ml-auto inline-flex items-center gap-2 text-sm text-ink">
              <input type="checkbox" checked={openOnly} onChange={(event) => setOpenOnly(event.target.checked)} className="size-4 accent-brand" />
              Faqat yechilmaganlar
            </label>
          )}
        </div>
      </div>

      {failed ? (
        <p className="card mt-6 p-6 text-center text-bad">Savollarni yuklab yoki tekshirib bo&apos;lmadi. Internetni tekshirib, sahifani yangilang.</p>
      ) : items === null ? (
        <p className="mt-8 text-center text-ink-muted">Yuklanmoqda…</p>
      ) : !current ? (
        <div className="card mt-6 p-8 text-center">
          <PartyPopper className="mx-auto size-10 text-brand" aria-hidden />
          <p className="mt-3 font-serif text-2xl text-heading">
            {queue.length === 0 ? (isMistakes ? "SAT xatolari ro'yxati bo'sh" : "Bu tanlovda savol qolmadi") : "Barakalla, hammasi tugadi!"}
          </p>
          {session.correct + session.wrong > 0 && (
            <p className="mt-2 text-ink-muted">
              Shu safar: {session.correct} ta to&apos;g&apos;ri, {session.wrong} ta xato.
            </p>
          )}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link href="/mashq/sat" className="btn-primary">
              Boshqa mavzu
            </Link>
            {!isMistakes && session.wrong > 0 && (
              <button type="button" className="btn" onClick={() => router.push(`/mashq/sat?rejim=${MISTAKES}`)}>
                Xatolarimni ishlash
              </button>
            )}
            <Link href="/test" className="btn">
              To&apos;liq test
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-6 flex items-center gap-3 text-sm">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-hover" aria-hidden>
              <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${(position / queue.length) * 100}%` }} />
            </div>
            <span className="font-semibold tabular-nums text-ink">
              {position + 1}/{queue.length}
            </span>
            <span className="inline-flex items-center gap-1 text-good tabular-nums" title="Shu safar to'g'ri">
              <Check className="size-4" aria-hidden /> {session.correct}
            </span>
          </div>

          <article className="card mt-3 p-5">
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="text-brand">{topicName[current.topic]}</span>
              <span className="chip py-0">{LEVEL_LABEL[current.level]}</span>
              {progressStore.get().sat[current.id] === "ok" && !checked && (
                <span className="ml-auto inline-flex items-center gap-1 text-good">
                  <Check className="size-3.5" aria-hidden /> oldin yechilgan
                </span>
              )}
            </div>
            <div className="text-lg">
              <Prompt en={current.promptEn} uz={current.promptUz} />
            </div>
            <div className="mt-4 space-y-2" role="radiogroup" aria-label="Javob variantlari">
              {current.choices.map((choice) => (
                <ChoiceButton
                  key={choice.letter}
                  choice={choice}
                  picked={picked === choice.letter}
                  checked={checked}
                  onPick={() => setPicked(picked === choice.letter ? "" : choice.letter)}
                />
              ))}
            </div>

            {checked && (
              <div className="mt-4">
                <p role="status" className={`flex items-center gap-1.5 font-semibold ${checked.result === "correct" ? "text-good" : "text-bad"}`}>
                  {checked.result === "correct" ? (
                    <>
                      <Check className="size-4" aria-hidden /> To&apos;g&apos;ri!
                    </>
                  ) : (
                    <>
                      <X className="size-4" aria-hidden /> Xato. To&apos;g&apos;ri javob: {checked.correct}
                    </>
                  )}
                </p>
                <div className="mt-2 rounded-lg border border-gold/30 bg-key-bg p-3">
                  <p className="font-semibold text-heading">
                    <span className="mr-1.5 text-xs font-bold tracking-widest text-gold">YECHIM</span>
                    <M>{checked.answer}</M>
                  </p>
                  <p lang="uz" className="lang-uz mt-1 text-[0.95rem] leading-relaxed text-uz">
                    <M>{checked.solutionUz}</M>
                  </p>
                  <p lang="en" className="lang-en mt-1 text-[0.95rem] leading-relaxed">
                    <M>{checked.solutionEn}</M>
                  </p>
                </div>
                {checked.result !== "correct" && (
                  <Link href={`/dars/${current.skill}`} className="mt-2 inline-block text-sm font-semibold text-brand hover:underline">
                    Mavzuni takrorlash: {current.skill}-dars →
                  </Link>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
              {checked ? (
                <button ref={nextButton} type="button" className="btn-primary" onClick={advance}>
                  Keyingi savol <ArrowRight className="size-4" aria-hidden />
                </button>
              ) : (
                <>
                  <button type="button" className="btn-primary" onClick={() => void check()} disabled={!picked || busy}>
                    {busy ? "…" : "Tekshirish"}
                  </button>
                  <button type="button" className="btn" onClick={advance}>
                    O&apos;tkazib yuborish
                  </button>
                </>
              )}
              <span className="ml-auto hidden text-xs text-ink-muted sm:inline">
                <kbd className="rounded border border-line px-1">A</kbd>–<kbd className="rounded border border-line px-1">D</kbd> tanlash,{" "}
                <kbd className="rounded border border-line px-1">Enter</kbd> tekshirish
              </span>
            </div>
          </article>
        </>
      )}
    </div>
  );
}

export function SatPracticeView({ topics, domains }: { topics: TopicInfo[]; domains: DomainInfo[] }) {
  const params = useSearchParams();
  const topic = topics.find((row) => row.id === params.get("mavzu"));
  const domain = domains.find((row) => row.id === params.get("bolim"));
  if (params.get("rejim") === MISTAKES) return <Drill key="xato" source={MISTAKES} title="SAT xatolarim" topics={topics} />;
  if (topic) return <Drill key={topic.id} source={`topic=${topic.id}`} title={topic.uz} topics={topics} />;
  if (domain) return <Drill key={domain.id} source={`domain=${domain.id}`} title={`${domain.uz} · aralash`} topics={topics} />;
  return <TopicGrid topics={topics} domains={domains} />;
}
