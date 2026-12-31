import { T } from "@/components/t";
import type { Metadata } from "next";
import { HoldGate } from "@/components/hold-gate";
import { Suspense } from "react";
import { PracticeTabs } from "@/components/practice-tabs";
import { SatPracticeView } from "@/components/sat-practice-view";
import { exams, type Domain } from "@/lib/exam";
import { satPractice, satTopics } from "@/lib/sat-practice";

export const metadata: Metadata = {
  title: "SAT uslubidagi savollar",
  description: "31 mavzu bo'yicha SAT Math uslubidagi A–D variantli savollar: uch daraja, darhol tekshiruv va to'liq yechim.",
  alternates: { canonical: "/mashq/sat" },
};

export default function SatPracticePage() {
  const domains = (Object.keys(exams.domains) as Domain[]).map((id) => ({ id, ...exams.domains[id] }));
  const topics = satTopics();
  return (
    <div className="reading mx-auto max-w-3xl">
      <p className="text-sm font-bold tracking-wide text-brand"><T uz={"O'QUVCHI UCHUN"} en={"FOR STUDENTS"} /></p>
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading sm:text-[2.5rem]"><T uz={"Mashq rejimi"} en={"Practice"} /></h1>
      <PracticeTabs active="sat" />
      <p className="prose-text mt-3 text-ink-muted">
        <T uz={"Haqiqiy SAT savollari kabi:"} en={"Like real SAT questions:"} />{" "}{topics.length}{" "}<T uz={"ta mavzu, har birida oson, o'rta va qiyin darajada jami"} en={"topics, each with easy, medium and hard levels,"} />{" "}
        {satPractice.levels * 3}{" "}<T uz={"tadan savol. Variantni tanlang, tekshiring, keyin to'liq yechimni o'qing. Xato javoblar «SAT xatolarim»ga tushadi."} en={"questions in each. Pick an option, check it, then read the full solution. Wrong answers go to “My SAT mistakes”."} />
      </p>
      <HoldGate>
        <Suspense fallback={<p className="mt-8 text-ink-muted"><T uz={"Yuklanmoqda…"} en={"Loading…"} /></p>}>
          <SatPracticeView topics={topics} domains={domains} />
        </Suspense>
      </HoldGate>
    </div>
  );
}
