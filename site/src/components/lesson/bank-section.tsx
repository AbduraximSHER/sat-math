"use client";

import { Check, ChevronLeft, ChevronRight, Eye, Printer, RotateCcw, Target } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { KeyPanel, KeyStatus, type LessonKeyData } from "@/components/lesson/practice-section";
import { MasteryLine } from "@/components/mastery-view";
import { SavedWhere } from "@/components/saved-where";
import { usePrefs } from "@/components/prefs";
import { Prompt } from "@/components/text";
import { useTeacherData } from "@/components/teacher-key";
import { AnswerBox } from "@/components/answer-box";
import type { BankItem } from "@/lib/guide";
import { resetBank, solvedCount, useProgress, type BankStatus } from "@/lib/progress";

const PAGE_SIZE = 10;
type Level = "all" | "oson" | "orta" | "sat";
type Status = "all" | "open" | "solved";
const NO_RESULTS: Record<string, BankStatus> = {};

export const LEVEL_LABEL: Record<string, string> = { oson: "Oson", orta: "O'rta", sat: "SAT" };

export function BankSection({ code, items }: { code: string; items: BankItem[] }) {
  const { answerMode } = usePrefs();
  const progress = useProgress();
  const results = progress.bank[code] ?? NO_RESULTS;
  const solved = solvedCount(progress, code);
  const [level, setLevel] = useState<Level>("all");
  const [status, setStatus] = useState<Status>("all");
  const [page, setPage] = useState(0);
  const keys = useTeacherData<LessonKeyData>(`/api/keys?code=${encodeURIComponent(code)}`);
  const keyById = useMemo(() => new Map((keys.data?.bank ?? []).map((row) => [row.id, row])), [keys.data]);

  const counts = useMemo(() => {
    const out: Record<Level, number> = { all: items.length, oson: 0, orta: 0, sat: 0 };
    for (const item of items) if (item.level in out) out[item.level as Level] += 1;
    return out;
  }, [items]);

  const filtered = useMemo(
    () =>
      items.filter(
        (item) =>
          (level === "all" || item.level === level) &&
          (status === "all" || (status === "solved") === (results[item.id] === "ok")),
      ),
    [items, level, status, results],
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount - 1);
  const pageItems = filtered.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);

  function goTo(next: number) {
    setPage(next);
    document.getElementById("bank")?.scrollIntoView({ block: "start" });
  }

  return (
    <>
      <p className="mb-4 text-sm leading-relaxed text-ink-muted">
        Har bir savolning javobi SymPy bilan tekshirilgan. Javobni yozing va <strong>Tekshirish</strong> ni bosing: sayt
        to&apos;g&apos;ri yoki noto&apos;g&apos;ri ekanini aytadi. Ikki marta noto&apos;g&apos;ri yozilsa, shu savolning yechimini ochish
        mumkin. <SavedWhere />
      </p>

      <div className="no-print card mb-4 space-y-3 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1" role="group" aria-label="Daraja">
            {(["all", "oson", "orta", "sat"] as Level[]).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setLevel(option);
                  setPage(0);
                }}
                aria-pressed={level === option}
                className={`rounded-md border px-2.5 py-1 text-sm ${
                  level === option ? "border-selected bg-selected text-on-selected" : "border-line bg-surface text-ink hover:bg-hover"
                }`}
              >
                {option === "all" ? "Hammasi" : LEVEL_LABEL[option]}
                <span className="ml-1 opacity-70">{counts[option]}</span>
              </button>
            ))}
          </div>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as Status);
              setPage(0);
            }}
            aria-label="Holat"
            className="h-8 rounded-md border border-line bg-surface px-2 text-sm text-ink"
          >
            <option value="all">Barcha savollar</option>
            <option value="open">Yechilmaganlar</option>
            <option value="solved">Yechilganlar</option>
          </select>
          <Link href={`/mashq?dars=${encodeURIComponent(code)}`} className="btn ml-auto h-8 text-xs">
            <Target className="size-3.5" aria-hidden />
            Bittadan yechish
          </Link>
          <Link href={`/mashq?dars=${encodeURIComponent(code)}&daraja=moslashuvchan`} className="btn h-8 text-xs" title="Savol darajasi javoblaringizga qarab o'zgaradi">
            <Target className="size-3.5" aria-hidden />
            Moslashuvchan mashq
          </Link>
          <Link href={`/varaq?dars=${encodeURIComponent(code)}${level === "all" ? "" : `&daraja=${level}`}`} className="btn h-8 text-xs">
            <Printer className="size-3.5" aria-hidden />
            Varaq qilish
          </Link>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-hover" aria-hidden>
            <div className="h-full rounded-full bg-good transition-[width]" style={{ width: `${solved}%` }} />
          </div>
          <span className="text-sm font-semibold text-ink tabular-nums">{solved}/100 yechildi</span>
          {solved > 0 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Shu darsdagi bank natijalarini o'chirasizmi?")) resetBank(code);
              }}
              className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-ink"
              title="Natijalarni tozalash"
            >
              <RotateCcw className="size-3.5" aria-hidden />
              <span className="sr-only sm:not-sr-only">Tozalash</span>
            </button>
          )}
        </div>
        <MasteryLine code={code} />
      </div>

      {filtered.length === 0 ? (
        <p className="card p-6 text-center text-ink-muted">Bu tanlovda savol qolmadi.</p>
      ) : (
        <ol className="space-y-3">
          {pageItems.map((item) => {
            const key = keyById.get(item.id);
            const state = results[item.id];
            return (
              <li key={item.id} className="avoid-break card p-4">
                <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold tracking-wide">
                  <span className="text-brand">#{item.id}</span>
                  <span className="chip py-0">{LEVEL_LABEL[item.level] ?? item.level}</span>
                  {state === "ok" && (
                    <span className="ml-auto inline-flex items-center gap-1 text-good">
                      <Check className="size-3.5" aria-hidden /> yechilgan
                    </span>
                  )}
                  {state === "no" && <span className="ml-auto text-bad">urinib ko&apos;rilgan</span>}
                  {state === "seen" && (
                    <span className="ml-auto inline-flex items-center gap-1 text-warn">
                      <Eye className="size-3.5" aria-hidden /> yechim ko&apos;rilgan
                    </span>
                  )}
                </div>
                <Prompt en={item.promptEn} uz={item.promptUz} />
                {answerMode && <AnswerBox code={code} id={item.id} />}
                {key && <KeyPanel answer={key.answer} en={key.solutionEn} uz={key.solutionUz} />}
              </li>
            );
          })}
        </ol>
      )}
      <KeyStatus state={keys.state} />

      {pageCount > 1 && (
        <nav className="no-print mt-5 flex flex-wrap items-center justify-center gap-1.5" aria-label="Sahifalar">
          <button type="button" className="btn size-9 px-0" disabled={current === 0} onClick={() => goTo(current - 1)} aria-label="Oldingi sahifa">
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          {Array.from({ length: pageCount }, (_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => goTo(index)}
              aria-current={index === current ? "page" : undefined}
              className={`size-9 rounded-lg border text-sm font-semibold ${
                index === current ? "border-selected bg-selected text-on-selected" : "border-line bg-surface text-ink hover:bg-hover"
              }`}
            >
              {index + 1}
            </button>
          ))}
          <button
            type="button"
            className="btn size-9 px-0"
            disabled={current >= pageCount - 1}
            onClick={() => goTo(current + 1)}
            aria-label="Keyingi sahifa"
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </nav>
      )}
    </>
  );
}
