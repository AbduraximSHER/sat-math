"use client";

import { useEn } from "@/components/prefs";
import { T } from "@/components/t";
import { CalendarClock, Flame, RotateCcw, Target } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { setExamDate, setGoal, setTarget, useProgress } from "@/lib/progress";
import { addDays, dayKey, daysUntil, dueReviews, streak } from "@/lib/study";

const MONTHS = ["yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avg", "sen", "okt", "noy", "dek"];
const WEEKDAYS = ["Ya", "Du", "Se", "Ch", "Pa", "Ju", "Sh"];
const WEEKDAYS_EN = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function formatDay(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  return `${date}-${MONTHS[month - 1]} ${year}`;
}

/** Today's key, set after mount so the server render and the first client render agree. */
export function useToday(): string | null {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => setToday(dayKey(Date.now())), []);
  return today;
}

/** Today's goal, streak, reviews due and the exam countdown, in one row of cards. */
export function StudyToday({ planHref = "/natijam#reja" }: { planHref?: string }) {
  const en = useEn();
  const progress = useProgress();
  const today = useToday();
  if (!today) return <div className="mt-4 h-[7.5rem]" aria-hidden />;
  const done = progress.days[today] ?? 0;
  const share = Math.min(1, done / progress.goal);
  const days = streak(progress.days, progress.goal, today);
  const due = dueReviews(progress.review, today).length;
  const left = progress.examDate ? daysUntil(progress.examDate, today) : null;

  return (
    <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div className="card flex flex-col gap-1 p-4">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-heading">
          <Target className="size-4 text-brand" aria-hidden /> <T uz="Bugungi maqsad" en="Today's goal" />
        </span>
        <span className="font-serif text-3xl tabular-nums text-heading">
          {done}
          <span className="text-lg text-ink-muted">/{progress.goal}</span>
        </span>
        <div
          className="h-2 overflow-hidden rounded-full bg-hover"
          role="progressbar"
          aria-valuenow={done}
          aria-valuemax={progress.goal}
          aria-label={(en ? "Questions solved today" : "Bugun yechilgan savollar")}
        >
          <div className={`h-full rounded-full ${share >= 1 ? "bg-good" : "bg-brand"}`} style={{ width: `${share * 100}%` }} />
        </div>
        <span className="text-xs text-ink-muted"><T uz={share >= 1 ? "Bajarildi, barakalla!" : `Yana ${progress.goal - done} ta savol`} en={share >= 1 ? "Done, well done!" : `${progress.goal - done} more questions`} /></span>
      </div>

      <div className="card flex flex-col gap-1 p-4">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-heading">
          <Flame className={`size-4 ${days ? "text-warn" : "text-ink-muted"}`} aria-hidden /> <T uz="Ketma-ket" en="Streak" />
        </span>
        <span className="font-serif text-3xl tabular-nums text-heading">
          {days} <span className="text-lg text-ink-muted"><T uz="kun" en="days" /></span>
        </span>
        <span className="text-xs text-ink-muted"><T uz={days ? "Maqsad bajarilgan kunlar ketma-ket." : "Bugun maqsadni bajarib, seriyani boshlang."} en={days ? "Days in a row you met your goal." : "Meet today's goal to start a streak."} /></span>
      </div>

      <Link href="/takrorlash" className="card group flex flex-col gap-1 p-4 hover:border-brand">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-heading">
          <RotateCcw className="size-4 text-brand" aria-hidden /> <T uz="Takrorlash" en="Review" />
        </span>
        <span className={`font-serif text-3xl tabular-nums ${due ? "text-bad" : "text-heading"}`}>{due}</span>
        <span className="text-xs text-ink-muted"><T uz={due ? "savol bugun takrorlanadi →" : "Bugun takrorlash yo'q."} en={due ? "questions to review today →" : "Nothing to review today."} /></span>
      </Link>

      <Link href={planHref} className="card group flex flex-col gap-1 p-4 hover:border-brand">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-heading">
          <CalendarClock className="size-4 text-brand" aria-hidden /> <T uz="SAT kuni" en="SAT day" />
        </span>
        {left === null ? (
          <>
            <span className="font-serif text-xl text-ink-muted"><T uz="belgilanmagan" en="not set" /></span>
            <span className="text-xs text-ink-muted"><T uz="Imtihon sanasini kiriting →" en="Enter your exam date →" /></span>
          </>
        ) : left >= 0 ? (
          <>
            <span className="font-serif text-3xl tabular-nums text-heading">
              {left} <span className="text-lg text-ink-muted"><T uz="kun" en="days" /></span>
            </span>
            <span className="text-xs text-ink-muted"><T uz={`${formatDay(progress.examDate!)} gacha`} en={`until ${progress.examDate}`} /></span>
          </>
        ) : (
          <>
            <span className="font-serif text-xl text-heading"><T uz="o'tdi" en="passed" /></span>
            <span className="text-xs text-ink-muted"><T uz="Yangi sanani kiriting →" en="Enter a new date →" /></span>
          </>
        )}
      </Link>
    </div>
  );
}

/** Goal and exam date settings, and the last two weeks of work. */
export function StudyPlan() {
  const en = useEn();
  const progress = useProgress();
  const today = useToday();
  const [goalText, setGoalText] = useState<string | null>(null);
  const [targetText, setTargetText] = useState<string | null>(null);
  const week = today ? Array.from({ length: 14 }, (_, index) => addDays(today, index - 13)) : [];
  const top = Math.max(progress.goal, ...week.map((day) => progress.days[day] ?? 0));

  return (
    <div className="card mt-4 space-y-5 p-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold text-heading"><T uz={"Kunlik maqsad (savol)"} en={"Daily goal (questions)"} /></span>
          <input
            type="number"
            min={1}
            max={200}
            inputMode="numeric"
            value={goalText ?? String(progress.goal)}
            onChange={(event) => setGoalText(event.target.value)}
            onBlur={() => {
              if (goalText !== null && Number(goalText) > 0) setGoal(Number(goalText));
              setGoalText(null);
            }}
            className="field h-10"
          />
          <span className="text-xs text-ink-muted"><T uz={"Dars savollari, SAT savollari va test javoblari hisoblanadi. 10–20 ta yaxshi boshlanish."} en={"Lesson questions, SAT questions and test answers all count. 10–20 is a good start."} /></span>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold text-heading"><T uz={"SAT imtihon sanasi"} en={"SAT exam date"} /></span>
          <span className="flex gap-2">
            <input
              type="date"
              value={progress.examDate ?? ""}
              min={today ?? undefined}
              onChange={(event) => setExamDate(event.target.value || null)}
              className="field h-10"
            />
            {progress.examDate && (
              <button type="button" className="btn h-10 shrink-0" onClick={() => setExamDate(null)}>
                <T uz={"Tozalash"} en={"Clear"} />
              </button>
            )}
          </span>
          <span className="text-xs text-ink-muted"><T uz={"Ro'yxatdan o'tgan sanangizni kiriting: bosh sahifada kunlar sanog'i chiqadi."} en={"Enter your registered date: a countdown appears on the home page."} /></span>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold text-heading"><T uz={"SAT Math maqsad bali"} en={"SAT Math target score"} /></span>
          <input
            type="number"
            min={200}
            max={800}
            step={10}
            inputMode="numeric"
            placeholder={(en ? "for example 700" : "masalan, 700")}
            value={targetText ?? (progress.target ? String(progress.target) : "")}
            onChange={(event) => setTargetText(event.target.value)}
            onBlur={() => {
              if (targetText !== null) setTarget(targetText.trim() ? Number(targetText) : null);
              setTargetText(null);
            }}
            className="field h-10"
          />
          <span className="text-xs text-ink-muted"><T uz={"200 dan 800 gacha. Har test natijasida maqsadgacha qancha qolgani ko'rinadi."} en={"From 200 to 800. Each test result shows how far you are."} /></span>
        </label>
      </div>

      {today && (
        <div>
          <p className="text-sm font-semibold text-heading"><T uz={"Oxirgi 14 kun"} en={"Last 14 days"} /></p>
          <div className="mt-2 flex h-28 items-end gap-1" aria-label={(en ? "Questions solved in the last 14 days" : "Oxirgi 14 kunda yechilgan savollar")}>
            {week.map((day) => {
              const count = progress.days[day] ?? 0;
              const [year, month, date] = day.split("-").map(Number);
              const weekday = (en ? WEEKDAYS_EN : WEEKDAYS)[new Date(year, month - 1, date).getDay()];
              return (
                <div key={day} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={en ? `${day}: ${count}` : `${formatDay(day)}: ${count} ta`}>
                  <span className="text-[0.65rem] tabular-nums text-ink-muted">{count || ""}</span>
                  <div
                    className={`w-full rounded-t ${count >= progress.goal ? "bg-good" : count ? "bg-brand/60" : "bg-hover"}`}
                    style={{ height: `${Math.max(4, (count / top) * 70)}%` }}
                  />
                  <span className={`text-[0.65rem] ${day === today ? "font-bold text-heading" : "text-ink-muted"}`}>{weekday}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
