"use client";

import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import { ArrowLeft, ArrowRight, Check, PartyPopper, Shuffle } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ExamTools } from "@/components/exam-tools";
import { SatQuestion, type SatItem } from "@/components/sat-question";
import { progressStore, useProgress, type Progress } from "@/lib/progress";

export type TopicInfo = { id: string; domain: string; en: string; uz: string; count: number };
export type DomainInfo = { id: string; uz: string; en: string };

type Item = SatItem;
type Level = 0 | 1 | 2 | 3;

const MISTAKES = "xato";
const LEVELS: { id: Level; label: React.ReactNode }[] = [
  { id: 0, label: <T uz="Hammasi" en="All" /> },
  { id: 1, label: <T uz="Oson" en="Easy" /> },
  { id: 2, label: <T uz="O'rta" en="Medium" /> },
  { id: 3, label: <T uz="Qiyin" en="Hard" /> },
];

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
            <span className="block font-semibold text-heading"><T uz={"SAT xatolarim"} en={"My SAT mistakes"} /></span>
            <span className="text-sm text-ink-muted"><T uz={"Noto'g'ri javob berilgan savollarni qayta yeching."} en={"Solve the questions you got wrong again."} /></span>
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
              <h2 className="font-serif text-xl text-heading"><T uz={domain.uz} en={domain.en} /></h2>
              <span lang="en" className="lang-both text-sm text-ink-muted">
                {domain.en}
              </span>
              <Link href={`/mashq/sat?bolim=${domain.id}`} className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
                <Shuffle className="size-3.5" aria-hidden />{" "}<T uz={"Aralash ("} en={"Mixed ("} />{solved}/{total})
              </Link>
            </div>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {rows.map((topic) => {
                const done = solvedIn(progress, topic.id);
                return (
                  <li key={topic.id}>
                    <Link href={`/mashq/sat?mavzu=${topic.id}`} className="card flex items-center gap-3 px-3 py-2.5 hover:border-brand">
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-heading"><T uz={topic.uz} en={topic.en} /></span>
                        <span lang="en" className="lang-both block truncate text-xs text-ink-muted">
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

/** One question at a time: pick A to D, check, read the solution, go on. */
function Drill({ source, title, topics }: { source: string; title: string; topics: TopicInfo[] }) {
  const en = useEn();
  const router = useRouter();
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [level, setLevel] = useState<Level>(0);
  const [openOnly, setOpenOnly] = useState(true);
  const [queue, setQueue] = useState<Item[]>([]);
  const [position, setPosition] = useState(0);
  const [session, setSession] = useState({ correct: 0, wrong: 0 });
  const isMistakes = source === MISTAKES;
  const topicName = useMemo(() => Object.fromEntries(topics.map((topic) => [topic.id, en ? topic.en : topic.uz])), [en, topics]);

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
  }, [items, level, openOnly, isMistakes, source]);

  const current = queue[position];

  const advance = useCallback(() => setPosition((previous) => previous + 1), []);
  const onChecked = useCallback(
    (correct: boolean) =>
      setSession((previous) => (correct ? { ...previous, correct: previous.correct + 1 } : { ...previous, wrong: previous.wrong + 1 })),
    [],
  );

  return (
    <div className="mt-6">
      <div className="card space-y-3 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/mashq/sat" className="btn h-8 px-2 text-sm">
            <ArrowLeft className="size-4" aria-hidden />{" "}<T uz={"Mavzular"} en={"Topics"} />
          </Link>
          <span className="font-semibold text-heading">{title}</span>
          <span className="ml-auto">
            <ExamTools />
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1" role="group" aria-label={(en ? "Level" : "Daraja")}>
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
              <T uz={"Faqat yechilmaganlar"} en={"Unsolved only"} />
            </label>
          )}
        </div>
      </div>

      {failed ? (
        <p className="card mt-6 p-6 text-center text-bad"><T uz={"Savollarni yuklab yoki tekshirib bo'lmadi. Internetni tekshirib, sahifani yangilang."} en={"Could not load or check the questions. Check the internet and reload the page."} /></p>
      ) : items === null ? (
        <p className="mt-8 text-center text-ink-muted"><T uz={"Yuklanmoqda…"} en={"Loading…"} /></p>
      ) : !current ? (
        <div className="card mt-6 p-8 text-center">
          <PartyPopper className="mx-auto size-10 text-brand" aria-hidden />
          <p className="mt-3 font-serif text-2xl text-heading">
            {queue.length === 0 ? (isMistakes ? <T uz={"SAT xatolari ro'yxati bo'sh"} en={"No SAT mistakes to review"} /> : <T uz={"Bu tanlovda savol qolmadi"} en={"No questions left in this selection"} />) : <T uz={"Barakalla, hammasi tugadi!"} en={"Well done, you finished them all!"} />}
          </p>
          {session.correct + session.wrong > 0 && (
            <p className="mt-2 text-ink-muted">
              <T uz={"Shu safar:"} en={"This time:"} />{" "}{session.correct}{" "}<T uz={"ta to'g'ri,"} en={"correct,"} />{" "}{session.wrong}{" "}<T uz={"ta xato."} en={"wrong."} />
            </p>
          )}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link href="/mashq/sat" className="btn-primary">
              <T uz={"Boshqa mavzu"} en={"Another topic"} />
            </Link>
            {!isMistakes && session.wrong > 0 && (
              <button type="button" className="btn" onClick={() => router.push(`/mashq/sat?rejim=${MISTAKES}`)}>
                <T uz={"Xatolarimni ishlash"} en={"Work on my mistakes"} />
              </button>
            )}
            <Link href="/test" className="btn">
              <T uz={"To'liq test"} en={"Full test"} />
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
            <span className="inline-flex items-center gap-1 text-good tabular-nums" title={(en ? "Correct this time" : "Shu safar to'g'ri")}>
              <Check className="size-4" aria-hidden /> {session.correct}
            </span>
          </div>

          <SatQuestion
            key={current.id}
            item={current}
            label={topicName[current.topic]}
            onChecked={onChecked}
            onNext={advance}
            badge={
              progressStore.get().sat[current.id] === "ok" && (
                <span className="ml-auto inline-flex items-center gap-1 text-good">
                  <Check className="size-3.5" aria-hidden />{" "}<T uz={"oldin yechilgan"} en={"solved before"} />
                </span>
              )
            }
          />
        </>
      )}
    </div>
  );
}

export function SatPracticeView({ topics, domains }: { topics: TopicInfo[]; domains: DomainInfo[] }) {
  const en = useEn();
  const params = useSearchParams();
  const topic = topics.find((row) => row.id === params.get("mavzu"));
  const domain = domains.find((row) => row.id === params.get("bolim"));
  const lesson = params.get("dars");
  if (params.get("rejim") === MISTAKES) return <Drill key="xato" source={MISTAKES} title={(en ? "My SAT mistakes" : "SAT xatolarim")} topics={topics} />;
  if (topic) return <Drill key={topic.id} source={`topic=${topic.id}`} title={en ? topic.en : topic.uz} topics={topics} />;
  if (domain) return <Drill key={domain.id} source={`domain=${domain.id}`} title={(en ? `${domain.en} · mixed` : `${domain.uz} · aralash`)} topics={topics} />;
  if (lesson && /^\d\.\d{1,2}$/.test(lesson))
    return <Drill key={`dars-${lesson}`} source={`skill=${lesson}`} title={(en ? `SAT questions for lesson ${lesson}` : `${lesson}-dars bo'yicha SAT savollari`)} topics={topics} />;
  return <TopicGrid topics={topics} domains={domains} />;
}
