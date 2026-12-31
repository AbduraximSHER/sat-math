"use client";

import { useTitle } from "@/components/lesson-titles";
import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import Link from "next/link";
import { useMemo } from "react";
import { useToday } from "@/components/study-today";
import { lessonMastery, STAGE_LABEL, STAGE_LABEL_EN, type Stage } from "@/lib/mastery";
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
  const en = useEn();
  const progress = useProgress();
  const today = useToday();
  const mastery = useMemo(() => (today ? lessonMastery(progress, code, today) : null), [progress, code, today]);
  if (!mastery || mastery.attempted === 0) return null;
  const sat = mastery.byLevel.sat;
  const hint =
    mastery.stage === "mastered"
      ? (en ? "Solid on SAT-level questions too." : "SAT darajasidagi savollarda ham ishonchli.")
      : mastery.byLevel.oson.attempted < 4
        ? (en ? "Start with the easy questions." : "Oson savollardan boshlang.")
        : sat.attempted < 4
          ? (en ? "Solve at least 4 SAT-level questions to master it." : "O'zlashtirish uchun SAT darajasidagi savollardan kamida 4 tasini yeching.")
          : (en ? "Answering right first time and doing your reviews raises the score." : "Birinchi urinishda to'g'ri javob berish va takrorlashlarni bajarish ballni oshiradi.");
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm" title={(en ? "Counts first tries, question level and reviews" : "Birinchi urinish, savol darajasi va takrorlashlar hisobga olinadi")}>
      <span className="text-ink-muted"><T uz={"O'zlashtirish:"} en={"Mastery:"} /></span>
      <span className={`font-semibold ${STAGE_TEXT[mastery.stage]}`}>
                <T uz={STAGE_LABEL[mastery.stage]} en={STAGE_LABEL_EN[mastery.stage]} />
              </span>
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
  const titleOf = useTitle();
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
        <T uz={"Hali dars savollari yechilmagan. Mashq rejimida bir nechta savol yeching: har dars bo'yicha o'zlashtirish darajasi shu yerda chiqadi."} en={"No lesson questions solved yet. Solve a few in Practice and your mastery for each lesson appears here."} />
      </p>
    );
  return (
    <div className="mt-4 space-y-3">
      <p className="text-sm text-ink-muted">
        <T uz={"Ball birinchi urinishdagi to'g'ri javoblarni, savol darajasini (SAT darajasi ko'proq hisoblanadi) va takrorlashga qolganlarni hisobga oladi. \"O'zlashtirildi\" uchun SAT darajasida ham ishonchli natija kerak. Eng past ballilar tepada."} en={"The score counts first-try correct answers, question level (SAT level counts more) and pending reviews. “Mastered” needs solid results at SAT level too. Lowest scores are on top."} />
      </p>
      <ul className="space-y-1.5">
        {rows.map((row) => (
          <li key={row.code}>
            <Link href={`/mashq?dars=${row.code}&daraja=moslashuvchan`} className="card flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 hover:border-brand">
              <span className="w-10 text-sm font-bold tabular-nums text-brand">{row.code}</span>
              <span className="min-w-0 flex-1 truncate text-sm text-heading">{titleOf(row.code, titles[row.code])}</span>
              <span className={`text-xs font-semibold ${STAGE_TEXT[row.stage]}`}>
                <T uz={STAGE_LABEL[row.stage]} en={STAGE_LABEL_EN[row.stage]} />
              </span>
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
