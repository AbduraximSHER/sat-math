"use client";

import { useEffect } from "react";
import { ArrowRight, ChartColumn, Compass, Gauge, ListChecks, PlayCircle, Sigma, Target, Timer } from "lucide-react";
import Link from "next/link";
import { isNewcomer, nextLesson, openGaps } from "@/lib/plan";
import { mistakesOf, solvedCount, useProgress } from "@/lib/progress";
import { useGate } from "@/lib/use-gate";

/** Keeps <html data-known> right after the first answers; before paint the script in prefs.tsx sets it. */
export function KnownSync() {
  const progress = useProgress();
  useEffect(() => {
    document.documentElement.dataset.known = isNewcomer(progress) ? "off" : "on";
  }, [progress]);
  return null;
}

export function ContinueButton({ titles, order }: { titles: Record<string, string>; order: string[] }) {
  const progress = useProgress();
  const { current } = useGate();
  const last = progress.last && titles[progress.last] ? progress.last : null;
  const gap = openGaps(progress, order)[0];
  const code = current ? current : last ? (nextLesson(progress, order, titles) ?? last) : (gap ?? order[0] ?? "0.1");
  const label = current ? `Davom etish: ${current}` : !last ? (gap ? `Boshlash: ${gap}-dars` : "Birinchi darsdan boshlash") : code === last ? `Davom etish: ${code}` : `Keyingi dars: ${code}`;
  return (
    <Link href={`/dars/${code}`} className="btn-primary h-11 px-5 text-base">
      <PlayCircle className="size-5" aria-hidden />
      {label}
    </Link>
  );
}

/** The first step for someone new. */
export function PlacementButton() {
  return (
    <Link href="/daraja" className="btn h-11 px-4 text-base">
      <Gauge className="size-5" aria-hidden />
      Daraja aniqlash testi
    </Link>
  );
}

export function DiagnosticButton() {
  return (
    <Link href="/diagnostika" className="btn-primary h-11 px-5 text-base">
      <Compass className="size-5" aria-hidden />
      Diagnostikadan boshlash
    </Link>
  );
}

export function UnitProgress({ codes }: { codes: string[] }) {
  const progress = useProgress();
  const done = codes.filter((code) => progress.done[code]).length;
  const solved = codes.reduce((sum, code) => sum + solvedCount(progress, code), 0);
  return (
    <div className="mt-3">
      <div className="h-1.5 overflow-hidden rounded-full bg-hover" aria-hidden>
        <div className="h-full rounded-full bg-brand" style={{ width: `${(done / codes.length) * 100}%` }} />
      </div>
      <p className="mt-1.5 flex justify-between text-xs text-ink-muted">
        <span>
          {done}/{codes.length} dars o&apos;tildi
        </span>
        {solved > 0 && <span className="hidden sm:inline">{solved} bank savoli yechildi</span>}
      </p>
    </div>
  );
}

export function UnitLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="card group block p-3.5 sm:p-5 transition-colors hover:border-brand">
      {children}
      <span className="mt-3 hidden items-center gap-1 text-sm font-semibold text-brand sm:inline-flex">
        Ochish <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
    </Link>
  );
}

/** The student's own corner on the home page: what to practise next. */
export function StudentPanel({ titles }: { titles: Record<string, string> }) {
  const progress = useProgress();
  const mistakes = mistakesOf(progress).filter((row) => titles[row.code]).length;
  const solved = Object.keys(titles).reduce((sum, code) => sum + solvedCount(progress, code), 0);
  const last = progress.last && titles[progress.last] ? progress.last : null;
  const satDone = Object.keys(progress.sat).length;
  const satWrong = Object.values(progress.sat).filter((status) => status === "no").length;
  return (
    <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3">
      <Link href="/test" className="card group flex flex-col gap-1 p-3.5 hover:border-brand sm:p-4">
        <Timer className="size-6 text-brand" aria-hidden />
        <span className="mt-1 font-semibold text-heading">To&apos;liq amaliy test</span>
        <span className="hidden text-sm leading-relaxed text-ink-muted sm:block">44 savol, 70 daqiqa, Desmos va taxminiy SAT ball.</span>
      </Link>
      <Link href={satWrong ? "/mashq/sat?rejim=xato" : "/mashq/sat"} className="card group flex flex-col gap-1 p-3.5 hover:border-brand sm:p-4">
        <ListChecks className="size-6 text-brand" aria-hidden />
        <span className="mt-1 font-semibold text-heading">SAT uslubidagi savollar</span>
        <span className="hidden text-sm leading-relaxed text-ink-muted sm:block">
          {satWrong
            ? `${satDone} ta yechildi, ${satWrong} ta xato. Xatolarni qayta ishlash.`
            : satDone
              ? `${satDone} ta yechildi. A–D variantli, mavzu va daraja bo'yicha.`
              : "Haqiqiy SAT kabi A–D variantli savollar: har mavzu, uch daraja, to'liq yechim."}
        </span>
      </Link>
      <Link href={last ? `/mashq?dars=${last}` : "/mashq"} className="card group flex flex-col gap-1 p-3.5 hover:border-brand sm:p-4">
        <Target className="size-6 text-brand" aria-hidden />
        <span className="mt-1 font-semibold text-heading">Mashq rejimi</span>
        <span className="hidden text-sm leading-relaxed text-ink-muted sm:block">
          {last ? `${last}-dars savollari bittadan, darhol tekshiruv bilan.` : "Savollar bittadan, darhol tekshiruv bilan."}
        </span>
      </Link>
      <Link href="/mashq?rejim=xato" className="card group flex flex-col gap-1 p-3.5 hover:border-brand sm:p-4">
        <span className={`font-serif text-3xl tabular-nums ${mistakes ? "text-bad" : "text-heading"}`}>{mistakes}</span>
        <span className="font-semibold text-heading">Xatolarim</span>
        <span className="hidden text-sm leading-relaxed text-ink-muted sm:block">
          {mistakes ? "Xato qilingan savollarni qayta yeching." : "Xato qilingan savollar shu yerga yig'iladi."}
        </span>
      </Link>
      <Link href="/formulalar" className="card group flex flex-col gap-1 p-3.5 hover:border-brand sm:p-4">
        <Sigma className="size-6 text-brand" aria-hidden />
        <span className="mt-1 font-semibold text-heading">Formulalar</span>
        <span className="hidden text-sm leading-relaxed text-ink-muted sm:block">SAT beradigan formulalar va yodda tutish kerak bo&apos;lganlari bir sahifada.</span>
      </Link>
      <Link href="/natijam" className="card group flex flex-col gap-1 p-3.5 hover:border-brand sm:p-4">
        <ChartColumn className="size-6 text-brand" aria-hidden />
        <span className="mt-1 font-semibold text-heading">Natijalarim</span>
        <span className="hidden text-sm leading-relaxed text-ink-muted sm:block">
          {solved ? `${solved} ta bank savoli yechildi.` : "Darslar bo'yicha natija va boshqa qurilmaga ko'chirish."}
        </span>
      </Link>
    </div>
  );
}
