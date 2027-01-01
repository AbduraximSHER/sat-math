import { T } from "@/components/t";
import { SavedWhere } from "@/components/saved-where";
import type { Metadata } from "next";
import { PlacementCard } from "@/components/placement-card";
import { MasteryList } from "@/components/mastery-view";
import { ResultsView } from "@/components/results-view";
import { TodayPlan } from "@/components/today-plan";
import { StudyPlan, StudyToday } from "@/components/study-today";
import { WeakSkills } from "@/components/weak-skills";
import { allLessons, guide } from "@/lib/guide";
import { satPractice } from "@/lib/sat-practice";

export const metadata: Metadata = {
  title: "Natijalarim",
  description: "Natijalaringiz: darslar bo'yicha yechilgan savollar, xatolar ro'yxati va natijani boshqa qurilmaga ko'chirish.",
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
  const titlesEn = Object.fromEntries(allLessons().map(({ lesson }) => [lesson.code, lesson.titleEn]));
  const order = allLessons().map(({ lesson }) => lesson.code);
  return (
    <div className="reading mx-auto max-w-3xl">
      <p className="text-sm font-bold tracking-wide text-brand"><T uz={"O'QUVCHI UCHUN"} en={"FOR STUDENTS"} /></p>
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading sm:text-[2.5rem]"><T uz={"Natijalarim"} en={"My results"} /></h1>
      <p className="prose-text mt-2 text-ink-muted">
        <SavedWhere />{" "}<T uz={"Sinfsiz boshqa qurilmaga o'tkazish uchun pastdagi «Ko'chirish» kodidan foydalaning."} en={"To move them to another device without a class, use the transfer code below."} />
      </p>
      <TodayPlan satSkill={satSkill} titles={titles} titlesEn={titlesEn} order={order} />
      <PlacementCard titles={titles} order={order} />
      <StudyToday planHref="#reja" />

      <section className="mt-10" aria-labelledby="ozlashtirish">
        <h2 id="ozlashtirish" className="font-serif text-2xl text-heading">
          <T uz={"Darslar bo'yicha o'zlashtirish"} en={"Mastery by lesson"} />
        </h2>
        <MasteryList titles={titles} />
      </section>

      <section className="mt-10" aria-labelledby="zaif">
        <h2 id="zaif" className="font-serif text-2xl text-heading">
          <T uz={"Zaif mavzular"} en={"Weak topics"} />
        </h2>
        <WeakSkills satSkill={satSkill} titles={titles} />
      </section>

      <section className="mt-10 scroll-mt-20" id="reja" aria-labelledby="reja-title">
        <h2 id="reja-title" className="font-serif text-2xl text-heading">
          <T uz={"Reja: kunlik maqsad, imtihon sanasi va maqsad bali"} en={"Plan: daily goal, exam date and target score"} />
        </h2>
        <StudyPlan />
      </section>

      <ResultsView units={units} />
    </div>
  );
}
