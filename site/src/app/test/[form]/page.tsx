import { T } from "@/components/t";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExamPage } from "@/components/exam-page";
import { exams, findForm } from "@/lib/exam";

export function generateStaticParams() {
  return exams.forms.map((form) => ({ form: String(form.form) }));
}

export async function generateMetadata({ params }: { params: Promise<{ form: string }> }): Promise<Metadata> {
  const { form } = await params;
  return {
    title: `Amaliy test ${form}-variant`,
    description: "SAT Math formatidagi to'liq amaliy test: 44 savol, 70 daqiqa, taxminiy ball.",
    alternates: { canonical: `/test/${form}` },
  };
}

export default async function ExamFormPage({ params }: { params: Promise<{ form: string }> }) {
  const { form } = await params;
  const number = Number(form);
  if (!findForm(number)) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-sm font-bold tracking-wide text-brand"><T uz={"TO'LIQ AMALIY TEST"} en={"FULL PRACTICE TEST"} /></p>
      <h1 className="mt-1 font-serif text-[2rem] leading-tight text-heading">{number}-variant</h1>
      <Suspense fallback={<p className="mt-8 text-ink-muted"><T uz={"Yuklanmoqda…"} en={"Loading…"} /></p>}>
        <ExamPage form={number} />
      </Suspense>
    </div>
  );
}
