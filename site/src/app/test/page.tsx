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
      <p className="text-sm font-bold tracking-wide text-brand">O&apos;QUVCHI UCHUN</p>
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading sm:text-[2.5rem]">To&apos;liq amaliy test</h1>
      <p className="prose-text mt-2 text-ink-muted">
        Haqiqiy Digital SAT Math kabi: 2 modul, har birida 22 savol va {exams.minutes} daqiqa. 2-modul birinchisining natijasiga
        qarab qiyinroq yoki osonroq bo&apos;ladi. Oxirida taxminiy ball, bo&apos;limlar tahlili va har savolning yechimi.
      </p>
      <ExamList forms={exams.forms.map((form) => form.form)} />
    </div>
  );
}
