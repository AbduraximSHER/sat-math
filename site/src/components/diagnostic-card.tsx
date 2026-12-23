"use client";

import { ArrowRight, Compass } from "lucide-react";
import Link from "next/link";
import { BlockBars } from "@/components/diagnostic-view";
import { useProgress } from "@/lib/progress";

/** On the results page: an invitation before the diagnostic, its short result after it. */
export function DiagnosticCard() {
  const { diagnostic } = useProgress();
  if (!diagnostic)
    return (
      <Link href="/diagnostika" className="card mt-4 flex items-center gap-4 border-line-brand bg-say-bg p-4 hover:border-brand">
        <Compass className="size-8 shrink-0 text-brand" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-heading">Qaysi darsdan boshlashni bilib oling</span>
          <span className="block text-sm text-ink-muted">Diagnostika testi: 15 savol, taxminan 20 daqiqa.</span>
        </span>
        <ArrowRight className="size-5 shrink-0 text-brand" aria-hidden />
      </Link>
    );
  return (
    <section className="card mt-4 p-4" aria-labelledby="diagnostika">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 id="diagnostika" className="font-serif text-xl text-heading">
          Diagnostika
        </h2>
        <Link href="/diagnostika" className="text-sm font-semibold text-brand hover:underline">
          Batafsil
        </Link>
      </div>
      <BlockBars form={diagnostic.form} skills={diagnostic.skills} />
    </section>
  );
}
