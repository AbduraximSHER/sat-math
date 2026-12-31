import { T } from "@/components/t";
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
  const lessons = allLessons().map(({ lesson }) => ({ value: lesson.code, label: `${lesson.code}. ${lesson.titleUz}`, labelEn: `${lesson.code}. ${lesson.titleEn}` }));
  const options = {
    lessons,
    topics: satPractice.topics.map((topic) => ({ value: topic.id, label: `${topic.uz} (${exams.domains[topic.domain].uz})`, labelEn: `${topic.en} (${exams.domains[topic.domain].en})` })),
    forms: exams.forms.map((form) => ({ value: String(form.form), label: `${form.form}-variant`, labelEn: `Version ${form.form}` })),
    titles: Object.fromEntries(allLessons().map(({ lesson }) => [lesson.code, lesson.titleUz])),
    titlesEn: Object.fromEntries(allLessons().map(({ lesson }) => [lesson.code, lesson.titleEn])),
  };
  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-sm font-bold tracking-wide text-brand"><T uz={"O'QITUVCHI UCHUN"} en={"FOR TEACHERS"} /></p>
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading sm:text-[2.5rem]"><T uz={"Admin panel"} en={"Admin panel"} /></h1>
      <p className="prose-text mt-2 text-ink-muted"><T uz={"Sinflar, o'quvchilar natijalari, topshiriqlar, e'lonlar va umumiy statistika."} en={"Classes, student results, assignments, announcements and overall statistics."} /></p>
      <AdminPanel options={options} />
    </div>
  );
}
