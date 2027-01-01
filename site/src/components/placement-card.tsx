"use client";

import { ArrowRight, Gauge } from "lucide-react";
import Link from "next/link";
import { LevelSteps } from "@/components/placement-view";
import { T } from "@/components/t";
import { useHold } from "@/lib/account";
import { levelInfo } from "@/lib/placement";
import { openGaps } from "@/lib/plan";
import { useProgress } from "@/lib/progress";

/** On the results page: an invitation before the level test, the level and the lessons still to cover after it. */
export function PlacementCard({ titles, order }: { titles: Record<string, string>; order: string[] }) {
  const progress = useProgress();
  const hold = useHold();
  const { placement } = progress;
  if (!placement) {
    if (!hold.ready || hold.on) return null;
    return (
      <Link href="/daraja" className="card mt-4 flex items-center gap-4 border-line-brand bg-say-bg p-4 hover:border-brand">
        <Gauge className="size-8 shrink-0 text-brand" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-heading"><T uz="Qaysi darsdan boshlashni bilib oling" en="Find out which lesson to start with" /></span>
          <span className="block text-sm text-ink-muted"><T uz="Daraja aniqlash testi: 4 bosqich, 20–30 daqiqa." en="Level test: 4 stages, 20–30 minutes." /></span>
        </span>
        <ArrowRight className="size-5 shrink-0 text-brand" aria-hidden />
      </Link>
    );
  }
  const info = levelInfo(placement.level);
  const gaps = openGaps(progress, order).filter((code) => titles[code]);
  return (
    <section className="card mt-4 p-4" aria-labelledby="daraja">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 id="daraja" className="font-serif text-xl text-heading">
          <T uz={`${placement.level}-daraja · ${info.uz}`} en={`Level ${placement.level} · ${info.en}`} />
        </h2>
        {!hold.on && (
          <Link href="/daraja" className="shrink-0 text-sm font-semibold text-brand hover:underline">
            <T uz="Batafsil" en="Details" />
          </Link>
        )}
      </div>
      <LevelSteps level={placement.level} />
      {gaps.length > 0 && (
        <p className="mt-3 text-sm text-ink">
          <T uz="Testdan keyin qolgan darslar:" en="Lessons left from the test:" />{" "}
          {gaps.map((code, index) => (
            <span key={code}>
              {index > 0 && ", "}
              <Link href={`/dars/${code}`} className="font-semibold text-brand hover:underline" title={titles[code]}>{code}</Link>
            </span>
          ))}
        </p>
      )}
    </section>
  );
}
