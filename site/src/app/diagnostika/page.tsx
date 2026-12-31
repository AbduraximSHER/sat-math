import { T } from "@/components/t";
import type { Metadata } from "next";
import { HoldGate } from "@/components/hold-gate";
import { DiagnosticView } from "@/components/diagnostic-view";
import { allLessons } from "@/lib/guide";

export const metadata: Metadata = {
  title: "Diagnostika testi",
  description: "15 savollik qisqa test: qaysi mavzular mustahkam, qaysi darsdan boshlash kerakligini ko'rsatadi.",
  alternates: { canonical: "/diagnostika" },
};

export default function DiagnosticPage() {
  const lessons = allLessons().map(({ lesson }) => ({ code: lesson.code, title: lesson.titleUz }));
  return (
    <div className="reading mx-auto max-w-3xl">
      <p className="text-sm font-bold tracking-wide text-brand"><T uz={"O'QUVCHI UCHUN"} en={"FOR STUDENTS"} /></p>
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading sm:text-[2.5rem]"><T uz={"Diagnostika testi"} en={"Diagnostic test"} /></h1>
      <HoldGate>
        <DiagnosticView lessons={lessons} />
      </HoldGate>
    </div>
  );
}
