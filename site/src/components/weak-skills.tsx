"use client";

import { useTitle } from "@/components/lesson-titles";
import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import { ArrowRight, BookOpen, ListChecks, Target } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { useExamHistory } from "@/lib/exam-history";
import { MIN_ANSWERS, skillTotals, weakSkills } from "@/lib/insights";
import { useProgress } from "@/lib/progress";

/** The lessons to work on next, from every answer this device has seen. */
export function WeakSkills({ satSkill, titles }: { satSkill: Record<string, string>; titles: Record<string, string> }) {
  const titleOf = useTitle();
  const en = useEn();
  const progress = useProgress();
  const history = useExamHistory();
  const rows = useMemo(
    () => skillTotals(progress, satSkill, history.slice(0, 3).map((attempt) => attempt.skills)).filter((row) => titles[row.code]),
    [progress, satSkill, history, titles],
  );
  const weak = weakSkills(rows);
  const satLessons = useMemo(() => new Set(Object.values(satSkill)), [satSkill]);
  const strong = rows.filter((row) => row.total >= MIN_ANSWERS && row.share >= 0.9).length;
  const answered = rows.reduce((sum, row) => sum + row.total, 0);

  if (answered < 10) {
    return (
      <p className="card mt-4 p-5 text-sm leading-relaxed text-ink-muted">
        <T uz={"Tahlil uchun hali javoblar kam ("} en={"Not enough answers to analyse yet ("} />{answered}{" "}<T uz={"ta). Mashq rejimida yoki to'liq testda kamida 10 ta savol yeching: shunda qaysi darslarni takrorlash kerakligi shu yerda chiqadi."} en={"). Solve at least 10 questions in Practice or a full test and the lessons to review appear here."} />
      </p>
    );
  }

  return (
    <div className="mt-4 space-y-3">
      <p className="text-sm text-ink-muted">
        {answered}{" "}<T uz={"ta javob bo'yicha: dars savollari, SAT uslubidagi savollar va oxirgi testlar."} en={"answers analysed: lesson questions, SAT-style questions and recent tests."} />{" "}{strong}{" "}<T uz={"ta darsda 90% dan yuqori."} en={"lessons above 90%."} />
      </p>
      {weak.length === 0 ? (
        <p className="card p-5 text-good"><T uz={"Hozircha zaif mavzu yo'q: har darsda kamida 75% to'g'ri. Yangi darslarga o'ting yoki to'liq test ishlang."} en={"No weak topics for now: at least 75% correct in every lesson. Move on or take a full test."} /></p>
      ) : (
        <ul className="space-y-2">
          {weak.map((row) => (
            <li key={row.code} className="card flex flex-wrap items-center gap-x-3 gap-y-2 p-3">
              <span className="w-12 text-sm font-bold tabular-nums text-brand">{row.code}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-heading">{titleOf(row.code, titles[row.code])}</span>
                <span className="mt-1 flex items-center gap-2">
                  <span className="h-1.5 w-28 overflow-hidden rounded-full bg-hover">
                    <span
                      className={`block h-full rounded-full ${row.share < 0.5 ? "bg-bad" : "bg-warn"}`}
                      style={{ width: `${row.share * 100}%` }}
                    />
                  </span>
                  <span className="text-xs tabular-nums text-ink-muted">
                    {row.correct}/{row.total} · {Math.round(row.share * 100)}%
                  </span>
                </span>
              </span>
              <span className="flex gap-1.5">
                <Link href={`/dars/${row.code}`} className="btn h-8 px-2 text-xs">
                  <BookOpen className="size-3.5" aria-hidden />{" "}<T uz={"Dars"} en={"Lesson"} />
                </Link>
                {satLessons.has(row.code) && (
                  <Link href={`/mashq/sat?dars=${row.code}`} className="btn h-8 px-2 text-xs" title={(en ? "SAT-style A–D questions" : "SAT uslubidagi A–D savollar")}>
                    <ListChecks className="size-3.5" aria-hidden />{" "}<T uz={"SAT"} en={"SAT"} />
                  </Link>
                )}
                <Link href={`/mashq?dars=${row.code}`} className="btn-primary h-8 px-2 text-xs">
                  <Target className="size-3.5" aria-hidden />{" "}<T uz={"Mashq"} en={"Practice"} />{" "}<ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
