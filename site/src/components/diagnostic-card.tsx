"use client";

import { T } from "@/components/t";
import { ArrowRight, Compass } from "lucide-react";
import Link from "next/link";
import { BlockBars } from "@/components/diagnostic-view";
import { useHold } from "@/lib/account";
import { useProgress } from "@/lib/progress";

/** On the results page: an invitation before the diagnostic, its short result after it. */
export function DiagnosticCard() {
  const { diagnostic } = useProgress();
  const hold = useHold();
  if (!diagnostic && (!hold.ready || hold.on)) return null;
  if (!diagnostic)
    return (
      <Link href="/diagnostika" className="card mt-4 flex items-center gap-4 border-line-brand bg-say-bg p-4 hover:border-brand">
        <Compass className="size-8 shrink-0 text-brand" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-heading"><T uz={"Qaysi darsdan boshlashni bilib oling"} en={"Find out which lesson to start with"} /></span>
          <span className="block text-sm text-ink-muted"><T uz={"Diagnostika testi: 15 savol, taxminan 20 daqiqa."} en={"Diagnostic test: 15 questions, about 20 minutes."} /></span>
        </span>
        <ArrowRight className="size-5 shrink-0 text-brand" aria-hidden />
      </Link>
    );
  return (
    <section className="card mt-4 p-4" aria-labelledby="diagnostika">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 id="diagnostika" className="font-serif text-xl text-heading">
          <T uz={"Diagnostika"} en={"Diagnostic"} />
        </h2>
        <Link href="/diagnostika" className="text-sm font-semibold text-brand hover:underline">
          <T uz={"Batafsil"} en={"Details"} />
        </Link>
      </div>
      <BlockBars form={diagnostic.form} skills={diagnostic.skills} />
    </section>
  );
}
