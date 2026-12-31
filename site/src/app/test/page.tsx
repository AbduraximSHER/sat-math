import { T } from "@/components/t";
import type { Metadata } from "next";
import { ExamList } from "@/components/exam-list";
import { exams } from "@/lib/exam";

export const metadata: Metadata = {
  title: "To'liq amaliy test",
  description: "SAT Math formatidagi to'liq test: 2 modul, 44 savol, 70 daqiqa, moslashuvchan 2-modul, Desmos va taxminiy ball.",
  alternates: { canonical: "/test" },
};

export default function ExamListPage() {
  return (
    <div className="reading mx-auto max-w-3xl">
      <p className="text-sm font-bold tracking-wide text-brand"><T uz={"O'QUVCHI UCHUN"} en={"FOR STUDENTS"} /></p>
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading sm:text-[2.5rem]"><T uz={"To'liq amaliy test"} en={"Full practice test"} /></h1>
      <p className="prose-text mt-2 text-ink-muted">
        <T uz={"Haqiqiy Digital SAT Math kabi: 2 modul, har birida 22 savol va"} en={"Like the real Digital SAT Math: 2 modules, each with 22 questions and"} />{" "}{exams.minutes}{" "}<T uz={"daqiqa. 2-modul birinchisining natijasiga qarab qiyinroq yoki osonroq bo'ladi. Oxirida taxminiy ball, bo'limlar tahlili va har savolning yechimi."} en={"minutes. The second module is harder or easier depending on the first. At the end you get an estimated score, a breakdown by section and a solution for every question."} />
      </p>
      <ExamList forms={exams.forms.map((form) => form.form)} />
    </div>
  );
}
