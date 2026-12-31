import { T } from "@/components/t";
import type { Metadata } from "next";
import { HoldGate } from "@/components/hold-gate";
import { ReviewView } from "@/components/review-view";
import { allLessons } from "@/lib/guide";
import { satPractice } from "@/lib/sat-practice";

export const metadata: Metadata = {
  title: "Takrorlash",
  description: "Xato qilingan savollar 1, 3 va 7 kundan keyin qaytadi: bugun takrorlanadigan savollar.",
  alternates: { canonical: "/takrorlash" },
};

export default function ReviewPage() {
  const titles = Object.fromEntries(allLessons().map(({ lesson }) => [lesson.code, lesson.titleUz]));
  const topics = Object.fromEntries(satPractice.topics.map((topic) => [topic.id, topic.uz]));
  return (
    <div className="reading mx-auto max-w-3xl">
      <p className="text-sm font-bold tracking-wide text-brand"><T uz={"O'QUVCHI UCHUN"} en={"FOR STUDENTS"} /></p>
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading sm:text-[2.5rem]"><T uz={"Takrorlash"} en={"Review"} /></h1>
      <p className="prose-text mt-2 text-ink-muted">
        <T uz={"Xato qilingan yoki yechimi ochilgan savol ertasi kuni shu yerga qaytadi. To'g'ri yechsangiz, 3 kundan keyin, keyin 7 kundan keyin yana chiqadi. Uch marta ketma-ket to'g'ri bo'lsa, ro'yxatdan chiqadi: endi u esda qolgan."} en={"A question you got wrong, or whose solution you opened, comes back here the next day. If you solve it, it returns after 3 days, then after 7. Three correct in a row removes it: you know it now."} />
      </p>
      <HoldGate>
        <ReviewView titles={titles} topics={topics} />
      </HoldGate>
    </div>
  );
}
