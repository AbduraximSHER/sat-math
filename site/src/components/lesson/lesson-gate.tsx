"use client";

import { useTitle } from "@/components/lesson-titles";
import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import { ArrowRight, CheckCircle2, Circle, Lock } from "lucide-react";
import Link from "next/link";
import { lessonWork } from "@/lib/gate";
import { useProgress } from "@/lib/progress";
import { useGate } from "@/lib/use-gate";

function Steps({ code }: { code: string }) {
  const en = useEn();
  const work = lessonWork(useProgress(), code);
  const steps = [
    { done: work.read, text: (en ? "Read the lesson and press “Mark as done” at the top" : "Darsni o'qib, tepadagi «O'tildi deb belgilash» tugmasini bosing") },
    { done: work.finished >= work.total, text: (en ? `Solve every practice question: ${work.finished}/${work.total}` : `Bankdagi hamma savolni ishlang: ${work.finished}/${work.total}`) },
  ];
  return (
    <ul className="mt-2 space-y-1 text-sm">
      {steps.map((step) => (
        <li key={step.text} className="flex items-start gap-2">
          {step.done ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-good" aria-label="bajarildi" /> : <Circle className="mt-0.5 size-4 shrink-0 text-ink-muted" aria-label="qoldi" />}
          <span>{step.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** Shows the lesson, or what to finish first when the class opens lessons one after another. */
export function LessonGate({ code, titles, children }: { code: string; titles: Record<string, string>; children: React.ReactNode }) {
  const titleOf = useTitle();
  const { gate, current, locked } = useGate();
  if (!gate || !current) return children;
  if (locked(code))
    return (
      <section className="card mx-auto max-w-xl p-6" aria-labelledby="yopiq-dars">
        <Lock className="size-7 text-brand" aria-hidden />
        <h1 id="yopiq-dars" className="mt-3 font-serif text-2xl text-heading">
          {code}-dars hali yopiq
        </h1>
        <p className="mt-2 text-ink-muted">
          <T uz={"Darslar ketma-ket ochiladi. Avval"} en={"Lessons open one after another. First"} />{" "}<T uz={`${current}-darsni tugating: ${titles[current]}.`} en={`finish lesson ${current}: ${titleOf(current, titles[current])}.`} />
        </p>
        <Steps code={current} />
        <Link href={`/dars/${current}`} className="btn-primary mt-5 h-11 px-5">
          {current}-darsga o&apos;tish <ArrowRight className="size-4" aria-hidden />
        </Link>
      </section>
    );
  const next = gate.lessons[gate.lessons.indexOf(code) + 1];
  return (
    <>
      {code === current && next && (
        <div className="no-print card mb-6 p-4" role="note">
          <p className="font-semibold text-heading">{next}-dars ochilishi uchun:</p>
          <Steps code={code} />
        </div>
      )}
      {children}
    </>
  );
}
