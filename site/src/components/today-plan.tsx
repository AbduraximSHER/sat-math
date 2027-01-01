"use client";

import { T } from "@/components/t";
import { ArrowRight, BookOpen, ClipboardCheck, Compass, RotateCcw, Target } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { useToday } from "@/components/study-today";
import { useExamHistory } from "@/lib/exam-history";
import { skillTotals, weakSkills } from "@/lib/insights";
import { dailyPlan, type PlanTask } from "@/lib/plan";
import { useProgress } from "@/lib/progress";
import { dayKey } from "@/lib/study";
import { useHold } from "@/lib/account";
import { useGate } from "@/lib/use-gate";

const ICON: Record<PlanTask["kind"], typeof Target> = { diagnostic: Compass, review: RotateCcw, gap: BookOpen, weak: Target, next: BookOpen, test: ClipboardCheck };

/** "Bugungi reja": a short list built from reviews due, the weakest lesson, the next lesson and the exam date. */
export function TodayPlan({ satSkill, titles, titlesEn, order }: { satSkill: Record<string, string>; titles: Record<string, string>; titlesEn?: Record<string, string>; order: string[] }) {
  const progress = useProgress();
  const history = useExamHistory();
  const today = useToday();
  const { current, locked } = useGate();
  const closed = useHold().on;
  const tasks = useMemo(() => {
    if (!today) return [];
    const rows = skillTotals(progress, satSkill, history.slice(0, 3).map((attempt) => attempt.skills));
    // With lessons opening one after another the next lesson is the current one, even if it is already marked as covered.
    const done = { ...progress.done };
    if (current) delete done[current];
    return dailyPlan({
      progress: current ? { ...progress, done } : progress,
      today,
      weak: weakSkills(rows).filter((row) => !locked(row.code)),
      order: current ? [current] : order,
      titles,
      titlesEn,
      lastTestDay: history[0] ? dayKey(history[0].finishedAt) : null,
      closed,
    });
  }, [progress, history, today, satSkill, titles, order, current, locked, titlesEn, closed]);

  if (!today) return <div className="mt-4 h-24" aria-hidden />;
  const minutes = tasks.filter((task) => task.kind !== "test").reduce((sum, task) => sum + task.minutes, 0);
  return (
    <section className="card mt-4 p-4" aria-labelledby="bugungi-reja">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="bugungi-reja" className="font-serif text-xl text-heading"><T uz="Bugungi reja" en="Today's plan" /></h3>
        {minutes > 0 && <span className="text-sm text-ink-muted"><T uz={`taxminan ${minutes} daqiqa`} en={`about ${minutes} min`} /></span>}
      </div>
      {tasks.length === 0 ? (
        <p className="mt-2 text-sm text-ink-muted"><T uz="Bugun uchun vazifa yo'q: takrorlash navbati bo'sh va hamma darslar belgilangan. Yangi test ishlab ko'ring." en="Nothing left for today: no reviews waiting and every lesson is marked. Try a new test." /></p>
      ) : (
        <ol className="mt-3 space-y-2">
          {tasks.map((task, index) => {
            const Icon = ICON[task.kind];
            return (
              <li key={task.id}>
                <Link href={task.href} className="flex items-center gap-3 rounded-lg border border-line px-3 py-2.5 hover:border-brand hover:bg-hover">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-sm font-bold text-brand">{index + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-heading"><T uz={task.title} en={task.en.title} /></span>
                    <span className="block text-xs text-ink-muted"><T uz={task.detail} en={task.en.detail} /></span>
                  </span>
                  <Icon className="hidden size-4 shrink-0 text-ink-muted sm:block" aria-hidden />
                  <span className="shrink-0 text-xs tabular-nums text-ink-muted"><T uz={task.minutes >= 60 ? "~70 daq" : `~${task.minutes} daq`} en={task.minutes >= 60 ? "~70 min" : `~${task.minutes} min`} /></span>
                  <ArrowRight className="size-4 shrink-0 text-brand" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
