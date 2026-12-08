"use client";

import { ArrowRight, ClipboardList } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { readSession, useExamHistory } from "@/lib/exam-history";

const MONTHS = ["yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avg", "sen", "okt", "noy", "dek"];
const pad = (value: number) => String(value).padStart(2, "0");
function when(time: number): string {
  const date = new Date(time);
  return `${date.getDate()}-${MONTHS[date.getMonth()]}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function ExamList({ forms }: { forms: number[] }) {
  const history = useExamHistory();
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => setOpen(readSession()?.form ?? null), []);
  const best = (form: number) => Math.max(0, ...history.filter((row) => row.form === form).map((row) => row.score.point));

  return (
    <div className="mt-6 space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {forms.map((form) => {
          const top = best(form);
          return (
            <Link key={form} href={`/test/${form}`} className="card group flex flex-col gap-1 p-4 hover:border-brand">
              <ClipboardList className="size-6 text-brand" aria-hidden />
              <span className="mt-1 font-semibold text-heading">{form}-variant</span>
              <span className="text-sm text-ink-muted">
                {open === form ? "Tugallanmagan — davom ettirish" : top ? `Eng yaxshi natija: ${top}` : "44 savol · 70 daqiqa"}
              </span>
              <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand">
                {open === form ? "Davom ettirish" : "Boshlash"}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          );
        })}
      </div>

      <section>
        <h2 className="font-serif text-xl text-heading">Oldingi natijalar</h2>
        {history.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">Hali test topshirilmagan. Natijalar shu qurilmada saqlanadi.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
            {history.map((row) => (
              <li key={row.finishedAt}>
                <Link href={`/test/${row.form}?natija=${row.finishedAt}`} className="flex items-center gap-3 px-4 py-3 hover:bg-hover">
                  <span className="font-serif text-2xl tabular-nums text-heading">{row.score.point}</span>
                  <span className="text-sm text-ink-muted">
                    {row.form}-variant · {row.score.raw}/44 · {when(row.finishedAt)}
                  </span>
                  <ArrowRight className="ml-auto size-4 text-ink-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
