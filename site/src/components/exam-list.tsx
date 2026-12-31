"use client";

import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import { ArrowRight, ClipboardList, Lock } from "lucide-react";
import { HoldNotice } from "@/components/hold-gate";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SavedWhere } from "@/components/saved-where";
import { ScoreTarget } from "@/components/score-target";
import { readSession, useExamHistory } from "@/lib/exam-history";
import { useTestLock } from "@/lib/account";

const MONTHS = ["yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avg", "sen", "okt", "noy", "dek"];
const pad = (value: number) => String(value).padStart(2, "0");
function when(time: number): string {
  const date = new Date(time);
  return `${date.getDate()}-${MONTHS[date.getMonth()]}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function ExamList({ forms }: { forms: number[] }) {
  const en = useEn();
  const history = useExamHistory();
  const lock = useTestLock();
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => setOpen(readSession()?.form ?? null), []);
  const best = (form: number) => Math.max(0, ...history.filter((row) => row.form === form).map((row) => row.score.point));
  // Suggest the first variant this device has not taken yet, so a student doesn't repeat a test by accident.
  const suggested = open === null ? forms.find((form) => !lock.locked(form) && !history.some((row) => row.form === form)) : undefined;
  // History is newest first: compare each attempt with the one before it.
  const change = (index: number) => (index + 1 < history.length ? history[index].score.point - history[index + 1].score.point : null);

  return (
    <div className="mt-6 space-y-6">
      {lock.hold && <HoldNotice className="" />}
      {forms.some((form) => lock.locked(form)) && (
        <p className="card flex items-start gap-3 p-4 text-sm text-ink-muted">
          <Lock className="mt-0.5 size-5 shrink-0" aria-hidden />
          <span>
            <span className="block font-semibold text-heading">
              <T uz={`${forms.filter((form) => lock.locked(form)).join(", ")}-variant yopiq`} en={`Closed: version ${forms.filter((form) => lock.locked(form)).join(", ")}`} />
            </span>
            {lock.hold ? <T uz={"Hozircha yopiq."} en={"Closed for now."} /> : <T uz={"O'qituvchi topshiriq qilib bersa, shu yerda ochiladi."} en={"Opens here when your teacher assigns it."} />}
          </span>
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        {forms.filter((form) => !lock.locked(form)).map((form) => {
          const top = best(form);
          return (
            <Link key={form} href={`/test/${form}`} className="card group flex flex-col gap-1 p-4 hover:border-brand">
              <span className="flex items-start justify-between gap-2">
                <ClipboardList className="size-6 text-brand" aria-hidden />
                {suggested === form && <span className="rounded-full bg-say-bg px-2 py-0.5 text-xs font-semibold text-brand"><T uz={"Keyingisi shu"} en={"Next up"} /></span>}
              </span>
              <span className="mt-1 font-semibold text-heading">{form}-variant</span>
              <span className="text-sm text-ink-muted">
                {open === form ? <T uz={"Tugallanmagan — davom ettirish"} en={"Unfinished — continue"} /> : top ? <T uz={`Eng yaxshi natija: ${top}`} en={`Best result: ${top}`} /> : <T uz={"44 savol · 70 daqiqa"} en={"44 questions · 70 minutes"} />}
              </span>
              <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand">
                {open === form ? <T uz={"Davom ettirish"} en={"Continue"} /> : <T uz={"Boshlash"} en={"Start"} />}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          );
        })}
      </div>

      <section>
        <h2 className="font-serif text-xl text-heading"><T uz={"Oldingi natijalar"} en={"Previous results"} /></h2>
        {history.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted"><T uz={"Hali test topshirilmagan."} en={"No tests taken yet."} />{" "}<SavedWhere /></p>
        ) : (
          <>
            <ScoreTarget score={Math.max(...history.map((row) => row.score.point))} className="mt-2" />
            <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-surface">
              {history.map((row, index) => {
                const delta = change(index);
                return (
                  <li key={row.finishedAt}>
                    <Link href={`/test/${row.form}?natija=${row.finishedAt}`} className="flex items-center gap-3 px-4 py-3 hover:bg-hover">
                      <span className="font-serif text-2xl tabular-nums text-heading">{row.score.point}</span>
                      <span className="text-sm text-ink-muted">
                        {row.form}-variant · {row.score.raw}/44 · {when(row.finishedAt)}
                      </span>
                      {delta !== null && delta !== 0 && (
                        <span className={`ml-auto text-sm font-semibold tabular-nums ${delta > 0 ? "text-good" : "text-bad"}`} title={(en ? "Compared with the previous test" : "Oldingi testga nisbatan")}>
                          {delta > 0 ? `+${delta}` : `−${-delta}`}
                        </span>
                      )}
                      <ArrowRight className={`${delta ? "" : "ml-auto "}size-4 text-ink-muted`} aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
