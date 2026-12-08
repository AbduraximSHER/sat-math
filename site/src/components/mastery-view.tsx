"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useToday } from "@/components/study-today";
import { lessonMastery, STAGE_LABEL, type Stage } from "@/lib/mastery";
import { useProgress } from "@/lib/progress";

const STAGE_COLOR: Record<Stage, string> = {
  new: "bg-hover",
  starting: "bg-bad",
  learning: "bg-warn",
  solid: "bg-brand",
  mastered: "bg-good",
};
const STAGE_TEXT: Record<Stage, string> = {
  new: "text-ink-muted",
  starting: "text-bad",
  learning: "text-warn",
  solid: "text-brand",
  mastered: "text-good",
};

/** One line under a lesson's bank progress: how well the lesson is mastered, and what it takes to go further. */
export function MasteryLine({ code }: { code: string }) {
  const progress = useProgress();
  const today = useToday();
  const mastery = useMemo(() => (today ? lessonMastery(progress, code, today) : null), [progress, code, today]);
  if (!mastery || mastery.attempted === 0) return null;
  const sat = mastery.byLevel.sat;
  const hint =
    mastery.stage === "mastered"
      ? "SAT darajasidagi savollarda ham ishonchli."
      : mastery.byLevel.oson.attempted < 4
        ? "Oson savollardan boshlang."
        : sat.attempted < 4
          ? "O'zlashtirish uchun SAT darajasidagi savollardan kamida 4 tasini yeching."
          : "Birinchi urinishda to'g'ri javob berish va takrorlashlarni bajarish ballni oshiradi.";
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm" title="Birinchi urinish, savol darajasi va takrorlashlar hisobga olinadi">
      <span className="text-ink-muted">O&apos;zlashtirish:</span>
      <span className={`font-semibold ${STAGE_TEXT[mastery.stage]}`}>{STAGE_LABEL[mastery.stage]}</span>
      <span className="h-1.5 w-24 overflow-hidden rounded-full bg-hover" aria-hidden>
        <span className={`block h-full rounded-full ${STAGE_COLOR[mastery.stage]}`} style={{ width: `${Math.round(mastery.score * 100)}%` }} />
      </span>
      <span className="tabular-nums text-ink-muted">{Math.round(mastery.score * 100)}%</span>
      <span className="text-xs text-ink-muted">{hint}</span>
    </div>
  );
}

/** Every lesson the student has started, with its mastery stage. */
export function MasteryList({ titles }: { titles: Record<string, string> }) {
  const progress = useProgress();
  const today = useToday();
  const rows = useMemo(() => {
    if (!today) return [];
    return Object.keys(titles)
      .map((code) => lessonMastery(progress, code, today))
      .filter((row) => row.attempted > 0)
      .sort((a, b) => a.score - b.score || a.code.localeCompare(b.code, undefined, { numeric: true }));
  }, [progress, titles, today]);
  if (!today) return null;
  if (rows.length === 0)
    return (
      <p className="card mt-4 p-5 text-sm leading-relaxed text-ink-muted">
        Hali dars savollari yechilmagan. Mashq rejimida bir nechta savol yeching: har dars bo&apos;yicha o&apos;zlashtirish darajasi shu yerda chiqadi.
      </p>
    );
  return (
    <div className="mt-4 space-y-3">
      <p className="text-sm text-ink-muted">
        Ball birinchi urinishdagi to&apos;g&apos;ri javoblarni, savol darajasini (SAT darajasi ko&apos;proq hisoblanadi) va takrorlashga qolganlarni hisobga oladi.
        &quot;O&apos;zlashtirildi&quot; uchun SAT darajasida ham ishonchli natija kerak. Eng past ballilar tepada.
      </p>
      <ul className="space-y-1.5">
        {rows.map((row) => (
          <li key={row.code}>
            <Link href={`/mashq?dars=${row.code}&daraja=moslashuvchan`} className="card flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 hover:border-brand">
              <span className="w-10 text-sm font-bold tabular-nums text-brand">{row.code}</span>
              <span className="min-w-0 flex-1 truncate text-sm text-heading">{titles[row.code]}</span>
              <span className={`text-xs font-semibold ${STAGE_TEXT[row.stage]}`}>{STAGE_LABEL[row.stage]}</span>
              <span className="h-1.5 w-20 overflow-hidden rounded-full bg-hover" aria-hidden>
                <span className={`block h-full rounded-full ${STAGE_COLOR[row.stage]}`} style={{ width: `${Math.round(row.score * 100)}%` }} />
              </span>
              <span className="w-9 text-right text-xs tabular-nums text-ink-muted">{Math.round(row.score * 100)}%</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
