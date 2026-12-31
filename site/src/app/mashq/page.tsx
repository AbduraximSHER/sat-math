import type { Metadata } from "next";
import { HoldGate } from "@/components/hold-gate";
import { Suspense } from "react";
import { PracticeTabs } from "@/components/practice-tabs";
import { PracticeView } from "@/components/practice-view";
import { guide } from "@/lib/guide";

export const metadata: Metadata = {
  title: "Mashq rejimi",
  description: "Bank savollarini bittadan yeching: javob darhol tekshiriladi, ikki urinishdan keyin yechim ochiladi, xatolar qayta beriladi.",
  alternates: { canonical: "/mashq" },
};

export default function PracticePage() {
  const units = guide.units.map((unit) => ({
    code: unit.code,
    titleUz: unit.titleUz,
    lessons: unit.lessons.map((lesson) => ({ code: lesson.code, titleUz: lesson.titleUz })),
  }));
  return (
    <div className="reading mx-auto max-w-3xl">
      <p className="text-sm font-bold tracking-wide text-brand">O&apos;QUVCHI UCHUN</p>
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading sm:text-[2.5rem]">Mashq rejimi</h1>
      <PracticeTabs active="bank" />
      <p className="prose-text mt-3 text-ink-muted">
        Savollar bittadan chiqadi. Javob yozing, <kbd className="rounded border border-line px-1">Enter</kbd> bosing. Ikki marta
        xato bo&apos;lsa, yechimni ochish mumkin. Xato qilingan savollar «Xatolarim» ro&apos;yxatiga tushadi.
      </p>
      <HoldGate>
        <Suspense fallback={<p className="mt-8 text-ink-muted">Yuklanmoqda…</p>}>
          <PracticeView units={units} />
        </Suspense>
      </HoldGate>
    </div>
  );
}
