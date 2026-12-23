import type { Metadata } from "next";
import { DiagnosticCard } from "@/components/diagnostic-card";
import { MasteryList } from "@/components/mastery-view";
import { ResultsView } from "@/components/results-view";
import { TodayPlan } from "@/components/today-plan";
import { StudyPlan, StudyToday } from "@/components/study-today";
import { WeakSkills } from "@/components/weak-skills";
import { allLessons, guide } from "@/lib/guide";
import { satPractice } from "@/lib/sat-practice";

export const metadata: Metadata = {
  title: "Natijalarim",
  description: "Shu brauzerdagi natijalar: darslar bo'yicha yechilgan savollar, xatolar ro'yxati va natijani boshqa qurilmaga ko'chirish.",
  alternates: { canonical: "/natijam" },
};

export default function ResultsPage() {
  const units = guide.units.map((unit) => ({
    code: unit.code,
    titleUz: unit.titleUz,
    lessons: unit.lessons.map((lesson) => ({ code: lesson.code, titleUz: lesson.titleUz, bank: lesson.bank.length })),
  }));
  const satSkill = Object.fromEntries(satPractice.items.map((item) => [item.id, item.skill]));
  const titles = Object.fromEntries(allLessons().map(({ lesson }) => [lesson.code, lesson.titleUz]));
  const order = allLessons().map(({ lesson }) => lesson.code);
  return (
    <div className="reading mx-auto max-w-3xl">
      <p className="text-sm font-bold tracking-wide text-brand">O&apos;QUVCHI UCHUN</p>
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading sm:text-[2.5rem]">Natijalarim</h1>
      <p className="prose-text mt-2 text-ink-muted">
        Natijalar faqat shu brauzerda saqlanadi, serverga yuborilmaydi. Boshqa telefon yoki kompyuterga o&apos;tsangiz, pastdagi
        «Ko&apos;chirish» kodidan foydalaning.
      </p>
      <TodayPlan satSkill={satSkill} titles={titles} order={order} />
      <DiagnosticCard />
      <StudyToday planHref="#reja" />

      <section className="mt-10" aria-labelledby="ozlashtirish">
        <h2 id="ozlashtirish" className="font-serif text-2xl text-heading">
          Darslar bo&apos;yicha o&apos;zlashtirish
        </h2>
        <MasteryList titles={titles} />
      </section>

      <section className="mt-10" aria-labelledby="zaif">
        <h2 id="zaif" className="font-serif text-2xl text-heading">
          Zaif mavzular
        </h2>
        <WeakSkills satSkill={satSkill} titles={titles} />
      </section>

      <section className="mt-10 scroll-mt-20" id="reja" aria-labelledby="reja-title">
        <h2 id="reja-title" className="font-serif text-2xl text-heading">
          Reja: kunlik maqsad, imtihon sanasi va maqsad bali
        </h2>
        <StudyPlan />
      </section>

      <ResultsView units={units} />
    </div>
  );
}
