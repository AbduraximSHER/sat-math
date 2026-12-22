import type { Metadata } from "next";
import { UnitProgress } from "@/components/home-progress";
import { LessonList } from "@/components/lesson-list";
import { guide } from "@/lib/guide";

export const metadata: Metadata = {
  title: "Darslar",
  description: "SAT Math bo'yicha 44 darsning hammasi, bo'limlar tartibida.",
  alternates: { canonical: "/darslar" },
};

export default function LessonsPage() {
  return (
    <div className="reading mx-auto max-w-3xl">
      <h1 className="font-serif text-[2.1rem] leading-tight text-heading sm:text-[2.5rem]">Darslar</h1>
      {guide.units.map((unit) => (
        <section key={unit.code} className="mt-8" aria-labelledby={`unit-${unit.code}`}>
          <h2 id={`unit-${unit.code}`} className="font-serif text-xl text-heading">
            {unit.code}-bo&apos;lim. {unit.titleUz}
          </h2>
          <UnitProgress codes={unit.lessons.map((lesson) => lesson.code)} />
          <LessonList lessons={unit.lessons.map(({ code, titleUz, titleEn }) => ({ code, titleUz, titleEn }))} />
        </section>
      ))}
    </div>
  );
}
