import type { Metadata } from "next";
import { ResultsView } from "@/components/results-view";
import { guide } from "@/lib/guide";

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
  return (
    <div className="reading mx-auto max-w-3xl">
      <p className="text-sm font-bold tracking-wide text-brand">O&apos;QUVCHI UCHUN</p>
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading sm:text-[2.5rem]">Natijalarim</h1>
      <p className="prose-text mt-2 text-ink-muted">
        Natijalar faqat shu brauzerda saqlanadi, serverga yuborilmaydi. Boshqa telefon yoki kompyuterga o&apos;tsangiz, pastdagi
        «Ko&apos;chirish» kodidan foydalaning.
      </p>
      <ResultsView units={units} />
    </div>
  );
}
