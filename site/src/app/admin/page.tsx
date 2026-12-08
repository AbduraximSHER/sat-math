import type { Metadata } from "next";
import { AdminPanel } from "@/components/admin-panel";
import { exams } from "@/lib/exam";
import { allLessons } from "@/lib/guide";
import { satPractice } from "@/lib/sat-practice";

export const metadata: Metadata = {
  title: "Admin panel",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  const lessons = allLessons().map(({ lesson }) => ({ value: lesson.code, label: `${lesson.code}. ${lesson.titleUz}` }));
  const options = {
    lessons,
    topics: satPractice.topics.map((topic) => ({ value: topic.id, label: `${topic.uz} (${exams.domains[topic.domain].uz})` })),
    forms: exams.forms.map((form) => ({ value: String(form.form), label: `${form.form}-variant` })),
    titles: Object.fromEntries(allLessons().map(({ lesson }) => [lesson.code, lesson.titleUz])),
  };
  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-sm font-bold tracking-wide text-brand">O&apos;QITUVCHI UCHUN</p>
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading sm:text-[2.5rem]">Admin panel</h1>
      <p className="prose-text mt-2 text-ink-muted">Sinflar, o&apos;quvchilar natijalari, topshiriqlar, e&apos;lonlar va umumiy statistika.</p>
      <AdminPanel options={options} />
    </div>
  );
}
