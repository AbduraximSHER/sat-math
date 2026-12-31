import { T } from "@/components/t";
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
      <p className="text-sm font-bold tracking-wide text-brand"><T uz={"O'QUVCHI UCHUN"} en={"FOR STUDENTS"} /></p>
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading sm:text-[2.5rem]"><T uz={"Mashq rejimi"} en={"Practice"} /></h1>
      <PracticeTabs active="bank" />
      <details className="mt-3 text-ink-muted">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-brand"><T uz={"Qanday ishlaydi?"} en={"How does it work?"} /></summary>
        <p className="prose-text">
          <T uz={"Savollar bittadan chiqadi. Javob yozing va"} en={"Questions come one at a time. Type your answer and press"} />{" "}<strong><T uz={"Tekshirish"} en={"Check"} /></strong>{" "}<T uz={"tugmasini bosing. Ikki marta xato bo'lsa, yechimni ochish mumkin. Xato qilingan savollar «Xatolarim» ro'yxatiga tushadi."} en={". After two wrong tries you can open the solution. Questions you miss go to “My mistakes”."} />
        </p>
      </details>
      <HoldGate>
        <Suspense fallback={<p className="mt-8 text-ink-muted"><T uz={"Yuklanmoqda…"} en={"Loading…"} /></p>}>
          <PracticeView units={units} />
        </Suspense>
      </HoldGate>
    </div>
  );
}
