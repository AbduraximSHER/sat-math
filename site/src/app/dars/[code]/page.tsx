import { T } from "@/components/t";
import { ArrowLeft, ArrowRight, Clock, Printer, Target } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WhenOpen } from "@/components/hold-gate";
import { BankSection } from "@/components/lesson/bank-section";
import { DoneToggle } from "@/components/lesson/done-toggle";
import { ExampleCard } from "@/components/lesson/example-card";
import { Fold } from "@/components/lesson/fold";
import { LessonGate } from "@/components/lesson/lesson-gate";
import { LessonEmbeds } from "@/components/lesson/lesson-embeds";
import { LessonVideos } from "@/components/lesson/lesson-videos";
import { PracticeSection } from "@/components/lesson/practice-section";
import { Toc, TocChips, type TocItem } from "@/components/lesson/toc";
import { M, Pair } from "@/components/text";
import { allLessons, findLesson, neighbors, type Lesson } from "@/lib/guide";
import { hasVideos, LESSON_EMBEDS, LESSON_VIDEOS } from "@/lib/videos";

export function generateStaticParams() {
  return allLessons().map(({ lesson }) => ({ code: lesson.code }));
}

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const found = findLesson(decodeURIComponent(code));
  if (!found) return { title: "Dars topilmadi" };
  const { lesson } = found;
  return {
    title: `${lesson.code}. ${lesson.titleUz}`,
    description: lesson.goalUz,
    alternates: { canonical: `/dars/${lesson.code}` },
    openGraph: { title: `Dars ${lesson.code}. ${lesson.titleUz}`, description: lesson.goalUz },
  };
}

function sectionsFor(lesson: Lesson): TocItem[] {
  const items: TocItem[] = [
    { id: "maqsad", label: <T uz="Maqsad" en="Goal" /> },
    { id: "oldin", label: <T uz="Oldindan bilishi kerak" en="Before you start" /> },
    { id: "yol", label: <T uz="O'qituvchi yo'li" en="Teacher's path" /> },
    { id: "tushuntirish", label: <T uz="Tushuntirish" en="Explanation" /> },
  ];
  if (hasVideos(lesson.code)) items.push({ id: "video", label: <T uz="Video dars" en="Video lesson" /> });
  if (lesson.figure) items.push({ id: "rasm", label: <T uz="Rasm" en="Figure" /> });
  if (lesson.extras.includes("error_log")) items.push({ id: "xato-daftari", label: <T uz="Xato daftari" en="Error log" /> });
  lesson.examples.forEach((example, index) =>
    items.push({ id: `misol-${index + 1}`, label: <T uz={`Misol ${index + 1} · ${example.kind === "sat" ? "SAT" : "Foundation"}`} en={`Example ${index + 1} · ${example.kind === "sat" ? "SAT" : "Foundation"}`} /> }),
  );
  items.push({ id: "xatolar", label: <T uz="Tez-tez xatolar" en="Common mistakes" /> }, { id: "mashq", label: <T uz="Sinf mashqi" en="Class practice" /> }, { id: "bank", label: <T uz="100 mashq banki" en="100 practice questions" /> });
  return items;
}

function Section({ id, title, children }: { id: string; title: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-10 scroll-mt-20">
      <h2 className="mb-3 font-serif text-2xl text-heading">{title}</h2>
      {children}
    </section>
  );
}

const titles = Object.fromEntries(allLessons().map(({ lesson }) => [lesson.code, lesson.titleUz]));

export default async function LessonPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const found = findLesson(decodeURIComponent(code));
  if (!found) notFound();
  const { unit, lesson } = found;
  const near = neighbors(lesson.code);
  const toc = sectionsFor(lesson);
  const showIntro = unit.lessons[0].code === lesson.code;
  const videos = LESSON_VIDEOS[lesson.code] ?? [];
  const embeds = LESSON_EMBEDS[lesson.code] ?? [];

  return (
    <LessonGate code={lesson.code} titles={titles}>
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_13.5rem] xl:gap-12">
      <article className="reading mx-auto w-full max-w-3xl xl:mx-0">
        <p className="text-sm text-ink-muted">
          <Link href={`/dars/${unit.lessons[0].code}`} className="hover:text-ink hover:underline">
            <T uz={`${unit.code}-bo'lim · ${unit.titleUz}`} en={`Unit ${unit.code} · ${unit.titleEn}`} />
          </Link>
        </p>
        <header className="mt-2">
          <p className="text-sm font-bold tracking-wide text-brand"><T uz={`DARS ${lesson.code}`} en={`LESSON ${lesson.code}`} /></p>
          <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading sm:text-[2.5rem]"><T uz={lesson.titleUz} en={lesson.titleEn} /></h1>
          <p lang="en" className="lang-both mt-1.5 text-lg italic text-ink-muted">
            {lesson.titleEn}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="chip">
              <Clock className="size-3.5" aria-hidden />{" "}<T uz={"40–50 daqiqa"} en={"40–50 minutes"} />
            </span>
            <span className="chip">
              {lesson.examples.length}{" "}<T uz={"misol ·"} en={"examples ·"} />{" "}{lesson.practice.length}{" "}<T uz={"mashq ·"} en={"practice ·"} />{" "}{lesson.bank.length}{" "}<T uz={"bank"} en={"in the bank"} />
            </span>
            <DoneToggle code={lesson.code} />
            <WhenOpen
              instead={
                <a href="#bank" className="no-print chip h-8 px-3 hover:text-ink">
                  <Target className="size-3.5" aria-hidden />{" "}<T uz={"Mashq qilish"} en={"Practise"} />
                </a>
              }
            >
            <Link href={`/mashq?dars=${encodeURIComponent(lesson.code)}`} className="no-print chip h-8 px-3 hover:text-ink">
              <Target className="size-3.5" aria-hidden />{" "}<T uz={"Mashq qilish"} en={"Practise"} />
            </Link>
            <Link href={`/varaq?dars=${encodeURIComponent(lesson.code)}`} className="no-print chip h-8 px-3 hover:text-ink">
              <Printer className="size-3.5" aria-hidden />{" "}<T uz={"Varaq"} en={"Worksheet"} />
            </Link>
            </WhenOpen>
          </div>
        </header>

        <div className="mt-6">
          <TocChips items={toc} />
        </div>

        {showIntro && (
          <details open className="card group mt-8 p-5">
            <summary className="cursor-pointer list-none">
              <span className="font-serif text-xl text-heading">
                <T uz={`${unit.code}-bo'lim. ${unit.titleUz}`} en={`Unit ${unit.code}. ${unit.titleEn}`} />
              </span>
              <span lang="en" className="lang-en ml-2 text-sm italic text-brand">
                {unit.titleEn}
              </span>
              <span className="no-print float-right text-xs text-ink-muted group-open:hidden"><T uz={"ochish"} en={"open"} /></span>
            </summary>
            <div className="mt-4">
              <Pair enBlocks={unit.introEn} uzBlocks={unit.introUz} />
            </div>
          </details>
        )}

        <Section id="maqsad" title={<T uz="Maqsad" en="Goal" />}>
          <Pair en={lesson.goalEn} uz={lesson.goalUz} />
        </Section>
        <Section id="oldin" title={<T uz="Oldindan bilishi kerak" en="Before you start" />}>
          <Pair en={lesson.prereqEn} uz={lesson.prereqUz} />
        </Section>
        {/* The teacher's notes stay folded so a student reading the lesson goes straight to the explanation. */}
        <details id="yol" className="card group mt-10 scroll-mt-20 p-5">
          <summary className="cursor-pointer list-none">
            <span className="font-serif text-xl text-heading"><T uz={"O'qituvchi yo'li"} en={"Teacher's path"} /></span>{" "}
            <span className="ml-2 text-sm text-ink-muted"><T uz={"· o'qituvchi uchun eslatma"} en={"· notes for the teacher"} /></span>{" "}
            <span className="no-print float-right text-xs text-ink-muted group-open:hidden"><T uz={"ochish"} en={"open"} /></span>
            <span className="no-print float-right hidden text-xs text-ink-muted group-open:inline"><T uz={"yopish"} en={"close"} /></span>
          </summary>
          <div className="mt-4">
            <Pair enBlocks={lesson.teacherEn} uzBlocks={lesson.teacherUz} />
          </div>
        </details>
        <Section id="tushuntirish" title={<T uz="Tushuntirish" en="Explanation" />}>
          <Pair enBlocks={lesson.explainEn} uzBlocks={lesson.explainUz} />
        </Section>

        {(videos.length > 0 || embeds.length > 0) && (
          <Section id="video" title={<T uz="Video dars" en="Video lesson" />}>
            {videos.length > 0 && <LessonVideos videos={videos} />}
            {embeds.length > 0 && (
              <div className={videos.length > 0 ? "mt-6" : undefined}>
                <LessonEmbeds videos={embeds} />
              </div>
            )}
          </Section>
        )}

        {lesson.figure && (
          <figure id="rasm" className="avoid-break my-10 scroll-mt-20">
            <Image
              src={`/figures/${lesson.figure}.svg`}
              alt={lesson.figureCaptionEn}
              width={1200}
              height={720}
              unoptimized
              className="mx-auto h-auto w-full rounded-xl border border-line bg-white p-2"
            />
            <figcaption className="mt-2 space-y-1 text-center text-sm text-ink-muted">
              <p lang="en" className="lang-en">
                <M>{lesson.figureCaptionEn}</M>
              </p>
              <p lang="uz" className="lang-uz text-uz">
                <M>{lesson.figureCaptionUz}</M>
              </p>
            </figcaption>
          </figure>
        )}

        {lesson.extras.includes("error_log") && (
          <Section id="xato-daftari" title={<T uz="Xato daftari" en="Error log" />}>
            <p className="prose-text mb-3">
              <T uz={"Shu jadvalni nusxa qiling. Har bir xato uchun bitta qator. Keyingi dars shu daftarning bir qatoridan boshlanadi."} en={"Copy this table. One row for each mistake. The next lesson starts from one row of this log."} />
            </p>
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-selected text-left text-on-selected">
                    {[["Sana", "Date"], ["Mavzu", "Topic"], ["Men nima qildim", "What I did"], ["To'g'ri g'oya", "The right idea"], ["Qayta sana", "Retry date"]].map(([cell, cellEn]) => (
                      <th key={cell} className="px-3 py-2 font-semibold">
                        <T uz={cell} en={cellEn} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 6 }, (_, row) => (
                    <tr key={row}>
                      {Array.from({ length: 5 }, (_, col) => (
                        <td key={col} className="h-10 border-t border-l border-line bg-surface first:border-l-0" />
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        )}

        {lesson.examples.map((example, index) => (
          <ExampleCard key={index} example={example} index={index} id={`misol-${index + 1}`} />
        ))}

        <Section id="xatolar" title={<T uz="Tez-tez uchraydigan xatolar" en="Common mistakes" />}>
          <ol className="space-y-3">
            {lesson.mistakes.map((mistake, index) => (
              <li key={index} className="avoid-break card flex gap-3 p-4">
                <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-bad-bg text-sm font-bold text-bad">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p lang="en" className="lang-en leading-relaxed">
                    <M>{mistake.en}</M>
                  </p>
                  <p lang="uz" className="lang-uz mt-1 leading-relaxed text-uz">
                    <M>{mistake.uz}</M>
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="mashq" title={<T uz="Sinf mashqi (5 ta)" en="Class practice (5)" />}>
          <PracticeSection code={lesson.code} items={lesson.practice} />
        </Section>

        <Fold id="bank" title={<T uz="100 mashq banki" en="100 practice questions" />}>
          <BankSection code={lesson.code} items={lesson.bank} />
        </Fold>

        <nav className="no-print mt-12 grid gap-3 sm:grid-cols-2" aria-label="Lessons / Darslar">
          {near.prev ? (
            <Link href={`/dars/${near.prev.code}`} className="card group p-4 hover:border-brand">
              <span className="flex items-center gap-1 text-xs font-semibold text-ink-muted">
                <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" aria-hidden />{" "}<T uz={"Oldingi dars"} en={"Previous lesson"} />
              </span>
              <span className="mt-1 block font-medium text-heading">
                {near.prev.code}. <T uz={near.prev.titleUz} en={near.prev.titleEn} />
              </span>
            </Link>
          ) : (
            <span className="hidden sm:block" />
          )}
          {near.next && (
            <Link href={`/dars/${near.next.code}`} className="card group p-4 text-right hover:border-brand">
              <span className="flex items-center justify-end gap-1 text-xs font-semibold text-ink-muted">
                <T uz={"Keyingi dars"} en={"Next lesson"} />{" "}<ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
              <span className="mt-1 block font-medium text-heading">
                {near.next.code}. <T uz={near.next.titleUz} en={near.next.titleEn} />
              </span>
            </Link>
          )}
        </nav>
      </article>

      <aside className="no-print hidden xl:block">
        <div className="sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto">
          <Toc items={toc} />
        </div>
      </aside>
    </div>
    </LessonGate>
  );
}
