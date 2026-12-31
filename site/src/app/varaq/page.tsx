import { T } from "@/components/t";
import type { Metadata } from "next";
import { HoldGate } from "@/components/hold-gate";
import { Suspense } from "react";
import { M } from "@/components/text";
import { WorksheetControls, WorksheetKey } from "@/components/worksheet-controls";
import { allLessons, findLesson } from "@/lib/guide";
import { LEVELS, LEVEL_LABEL, lessonRange, parseCount, parseLevels, pickWorksheet } from "@/lib/worksheet";

export const metadata: Metadata = {
  title: "Mashq varag'i",
  description: "Bank savollaridan mashq varag'i: bir yoki bir nechta dars, daraja va son tanlanadi, Word fayl qilib yuklab olinadi yoki chop etiladi.",
  alternates: { canonical: "/varaq" },
};

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function WorksheetPage({ searchParams }: { searchParams: Search }) {
  const params = await searchParams;
  const one = (name: string) => (Array.isArray(params[name]) ? params[name]?.[0] : params[name]) as string | undefined;
  const from = findLesson(one("dars") ?? "")?.lesson.code ?? "0.1";
  const lessons = lessonRange(allLessons().map((item) => item.lesson), from, one("gacha"));
  const levels = parseLevels(one("daraja"));
  const variant = Math.abs(Math.floor(Number(one("variant")))) || 0;
  const compact = one("joy") === "ixcham";

  const sections = pickWorksheet(lessons, levels, parseCount(one("soni")), variant);
  const total = sections.reduce((sum, section) => sum + section.items.length, 0);
  const starts = sections.map((_, index) => sections.slice(0, index).reduce((sum, section) => sum + section.items.length, 0));
  const several = lessons.length > 1;
  const range = `${lessons[0].code}–${lessons[lessons.length - 1].code}`;
  const title = several ? `Darslar ${range}` : `Dars ${lessons[0].code}. ${lessons[0].titleUz}`;
  const levelText = levels.length === LEVELS.length ? "aralash daraja" : levels.map((level) => LEVEL_LABEL[level]).join(" + ");
  const titleEn = several ? `Lessons ${range}` : `Lesson ${lessons[0].code}. ${lessons[0].titleEn}`;
  const levelTextEn = levels.length === LEVELS.length ? "mixed levels" : levels.map((level) => ({ oson: "Easy", orta: "Medium", sat: "SAT" })[level]).join(" + ");
  const subtitleEn = `${levelTextEn} · ${total} questions${variant ? ` · version ${variant}` : ""}`;
  const subtitle = `${levelText} · ${total} savol${variant ? ` · variant ${variant}` : ""}`;
  const fileName = `varaq-${several ? range.replace("–", "-") : lessons[0].code}-${levels.join("-")}-${total}${variant ? `-v${variant}` : ""}.docx`;
  const options = allLessons().map(({ unit: u, lesson: l }) => ({
    code: l.code,
    label: l.titleUz,
    labelEn: l.titleEn,
    unit: `${u.code}-bo'lim. ${u.titleUz}`,
    unitEn: `Unit ${u.code}. ${u.titleEn}`,
  }));

  return (
    <HoldGate>
    <article className="reading mx-auto max-w-3xl">
      <div className="no-print">
        <p className="text-sm font-bold tracking-wide text-brand"><T uz={"CHOP ETISH UCHUN"} en={"FOR PRINTING"} /></p>
        <h1 className="mt-1 font-serif text-[2.3rem] leading-tight text-heading"><T uz={"Mashq varag'i"} en={"Worksheet"} /></h1>
        <p className="prose-text mt-3 text-ink-muted">
          <T uz={"Bir yoki bir nechta darsning bank savollaridan varaq tuzing, uni Word fayl qilib yuklab oling yoki chop eting. «Yangi variant» savollarni aralashtiradi; havola shu variantni eslab qoladi, shuning uchun ikki guruhga ikki xil varaq berish oson. Til tugmasi varaqdagi tilni ham belgilaydi."} en={"Build a sheet from the practice questions of one or more lessons, then download it as a Word file or print it. “New version” shuffles the questions and the link remembers that version, so two groups can easily get different sheets. The language button also sets the sheet's language."} />
        </p>
      </div>

      <Suspense>
        <WorksheetControls lessons={options} doc={{ title, subtitle, sections, compact }} fileName={fileName} />
      </Suspense>

      <header className="border-b-2 border-heading pb-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-xs font-bold tracking-widest text-ink-muted"><T uz={"SAT MATH · MASHQ VARAG'I"} en={"SAT MATH · WORKSHEET"} /></p>
          <p className="text-xs text-ink-muted"><T uz={subtitle} en={subtitleEn} /></p>
        </div>
        <h2 className="mt-1 font-serif text-2xl text-heading"><T uz={title} en={titleEn} /></h2>
        {!several && (
          <p lang="en" className="lang-en text-sm italic text-ink-muted">
            {lessons[0].titleEn}
          </p>
        )}
        <div className="mt-4 grid grid-cols-2 gap-6 text-sm">
          <p className="border-b border-ink-muted pb-1"><T uz={"Ism:"} en={"Name:"} /></p>
          <p className="border-b border-ink-muted pb-1"><T uz={"Sana:"} en={"Date:"} /></p>
        </div>
      </header>

      {sections.map((section, part) => (
        <section key={section.code}>
          {several && (
            <h3 className="mt-8 font-serif text-lg text-heading">
              {section.code}. {section.titleUz}
            </h3>
          )}
          <ol className={compact ? "mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-2 print:grid-cols-2" : "mt-6 space-y-5"}>
            {section.items.map((item, index) => (
              <li key={item.id} className="avoid-break flex gap-3">
                <span className="w-7 shrink-0 text-right font-bold text-heading">{starts[part] + index + 1}.</span>
                <div className="min-w-0 flex-1">
                  <p lang="en" className="lang-en leading-relaxed">
                    <M>{item.promptEn}</M>
                  </p>
                  <p lang="uz" className="lang-uz leading-relaxed text-uz">
                    <M>{item.promptUz}</M>
                  </p>
                  {!compact && <div className="h-16" aria-hidden />}
                  <p className="mt-2 text-sm text-ink-muted">
                    <T uz={"Javob:"} en={"Answer:"} />{" "}<span className="inline-block w-40 border-b border-ink-muted" />
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}

      <WorksheetKey sections={sections.map(({ code, items }) => ({ code, ids: items.map((item) => item.id) }))} />
    </article>
    </HoldGate>
  );
}
