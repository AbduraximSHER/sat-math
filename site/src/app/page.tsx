import { BookOpen, ChevronDown, ClipboardCheck, KeyRound, PenLine, Printer, Target } from "lucide-react";
import Link from "next/link";
import { SignedInOnly } from "@/components/hold-gate";
import { ContinueButton, DiagnosticButton, KnownSync, PlacementButton, StudentPanel, UnitLink, UnitProgress } from "@/components/home-progress";
import { StudyToday } from "@/components/study-today";
import { TodayPlan } from "@/components/today-plan";
import { AssignmentsPanel } from "@/components/account";
import { exams } from "@/lib/exam";
import { guide } from "@/lib/guide";
import { satPractice } from "@/lib/sat-practice";

const FACTS = [
  { value: "2", label: "modul" },
  { value: "44", label: "savol" },
  { value: "70", label: "daqiqa" },
  { value: "Desmos", label: "har savolda" },
  { value: "0", label: "noto'g'ri javob jarimasi" },
];

const STEPS = [
  {
    icon: Target,
    title: "Maqsaddan boshlang",
    body: "Darsni o'zbekcha maqsad bilan oching. Til tugmasi (UZ / EN) kerakli tilni qoldiradi.",
  },
  {
    icon: PenLine,
    title: "Misolni qadamma-qadam",
    body: "Foundation misolni doskada yeching. «Qadamma-qadam» tugmasi qadamlarni birma-bir ochadi.",
  },
  {
    icon: KeyRound,
    title: "Kalit faqat sizga",
    body: "Javob kaliti admin parolingiz bilan ochiladi. Ekranni sinfga ko'rsatishdan oldin uni qulf tugmasi bilan yoping: yopiq kalitda javoblar sahifaga yuklanmaydi.",
  },
  {
    icon: ClipboardCheck,
    title: "O'quvchi o'zi tekshiradi",
    body: "Har darsda 100 ta bank savoli. O'quvchi javob yozadi, sayt to'g'ri-noto'g'rini aytadi, kalitni ochmaydi.",
  },
];

export default function HomePage() {
  const titles = Object.fromEntries(guide.units.flatMap((unit) => unit.lessons.map((lesson) => [lesson.code, lesson.titleUz])));
  const order = guide.units.flatMap((unit) => unit.lessons.map((lesson) => lesson.code));
  const satSkill = Object.fromEntries(satPractice.items.map((item) => [item.id, item.skill]));
  const totalLessons = guide.units.reduce((sum, unit) => sum + unit.lessons.length, 0);
  const bankTotal = guide.units.reduce((sum, unit) => sum + unit.lessons.reduce((inner, lesson) => inner + lesson.bank.length, 0), 0);
  const STATS = [
    { value: String(totalLessons), label: "dars, ikki tilda" },
    { value: String(exams.forms.length), label: "to'liq amaliy test" },
    { value: String(satPractice.items.length), label: "SAT uslubidagi savol" },
    { value: bankTotal.toLocaleString("en-US").replace(/,/g, " "), label: "dars bank savoli" },
  ];

  const about = (
    <>
      Kasrlarni qo&apos;shish, ayirish, ko&apos;paytirish va bo&apos;lishni biladigan sinf uchun. {totalLessons} dars raqamli SAT Math
      bo&apos;limining qolganini tartib bilan o&apos;tadi. Har bir dars ikki tilda: chuqur tushuntirish, yechilgan misollar, beshta sinf
      mashqi va o&apos;zini o&apos;zi tekshiradigan 100 ta bank savoli.
    </>
  );
  const stats = (className: string) => (
    <dl className={className} aria-label="Saytda nima bor">
      {STATS.map((stat) => (
        <div key={stat.label} className="flex flex-col rounded-xl border border-line bg-surface-2 px-3 py-2">
          <dt className="order-2 text-xs leading-snug text-ink-muted">{stat.label}</dt>
          <dd className="order-1 font-serif text-2xl leading-tight tabular-nums text-heading">{stat.value}</dd>
        </div>
      ))}
    </dl>
  );

  const steps = (className: string) => (
    <div className={className}>
      {STEPS.map(({ icon: Icon, title, body }, index) => (
        <div key={title} className="card flex gap-4 p-4">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-say-bg text-brand">
            <Icon className="size-5" aria-hidden />
          </span>
          <div>
            <p className="font-semibold text-heading">
              {index + 1}. {title}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink">{body}</p>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="reading mx-auto max-w-4xl">
      <KnownSync />
      <header className="only-known flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-4xl leading-tight text-heading">SAT Math</h1>
        <ContinueButton titles={titles} order={order} />
      </header>

      <section className="only-new relative overflow-hidden rounded-3xl border border-line bg-surface px-5 py-8 sm:px-10 sm:py-14">
        <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_11rem] md:items-start">
          <div>
            <p className="text-sm font-bold tracking-widest text-brand">DIGITAL SAT · SINF UCHUN</p>
            <h1 className="mt-3 font-serif text-5xl leading-[1.05] text-heading sm:text-6xl">SAT Math</h1>
            <p className="mt-2 font-serif text-2xl text-ink-muted">O&apos;qituvchi va o&apos;quvchi uchun</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <DiagnosticButton />
              <PlacementButton />
              <Link href="/darslar" className="btn h-11 px-4 text-base">
                <BookOpen className="size-5" aria-hidden /> Darslar
              </Link>
              <Link href="/varaq" className="btn hidden h-11 px-4 text-base sm:inline-flex">
                <Printer className="size-5" aria-hidden /> Mashq varag&apos;i
              </Link>
            </div>
            <p className="mt-3 text-sm text-ink-muted">
              Diagnostika: 15 savol, qaysi darsdan boshlashni ko&apos;rsatadi. Daraja testi: 4 bosqich, darajangizni (1–5) aniqlaydi, natija
              o&apos;qituvchiga boradi.
            </p>
            <p className="prose-text mt-6 max-w-2xl">{about}</p>
          </div>
          {stats("grid grid-cols-2 gap-2 md:grid-cols-1")}
        </div>
      </section>

      <section className="mt-6" aria-labelledby="student">
        <h2 id="student" className="only-new mt-4 font-serif text-2xl text-heading">
          O&apos;quvchi uchun
        </h2>
        <TodayPlan satSkill={satSkill} titles={titles} order={order} />
        <AssignmentsPanel />
        <div className="only-known">
          <StudyToday />
        </div>
        <StudentPanel titles={titles} />
      </section>

      <section className="mt-10" aria-labelledby="units">
        <h2 id="units" className="font-serif text-2xl text-heading">
          Bo&apos;limlar
        </h2>
        <SignedInOnly>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-4">
          {guide.units.map((unit) => (
            <UnitLink key={unit.code} href={`/dars/${unit.lessons[0].code}`}>
              <p className="text-xs font-bold tracking-wide text-brand">
                {unit.code}-BO&apos;LIM · {unit.lessons.length} DARS
              </p>
              <p className="mt-1 font-serif text-lg leading-snug text-heading sm:text-xl">{unit.titleUz}</p>
              <p lang="en" className="hidden text-sm italic text-ink-muted sm:block">
                {unit.titleEn}
              </p>
              <UnitProgress codes={unit.lessons.map((lesson) => lesson.code)} />
            </UnitLink>
          ))}
        </div>
        </SignedInOnly>
      </section>

      <section className="mt-10" aria-labelledby="exam">
        <h2 id="exam" className="font-serif text-2xl text-heading">
          Imtihon
        </h2>
        <dl className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3">
          {FACTS.map((fact) => (
            <div key={fact.label} className="card px-3 py-2.5 sm:px-4 sm:py-3">
              <dt className="sr-only">{fact.label}</dt>
              <dd className="font-serif text-2xl text-heading">{fact.value}</dd>
              <dd className="text-sm leading-snug text-ink-muted">{fact.label}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 rounded-xl border border-line-brand bg-say-bg px-4 py-3 text-[0.97rem] leading-relaxed">
          <strong>Nuqta — o&apos;nli kasr belgisi.</strong> 3.5 — uch butun besh o&apos;ndan. 3,500 — uch ming besh yuz. Javob
          maydonida 3,5 yozilsa, sayt buni eslatadi.
        </p>
      </section>

      <section className="mt-10" aria-labelledby="class">
        <h2 id="class" className="font-serif text-2xl text-heading">
          O&apos;qituvchi uchun: sinfda
        </h2>
        <details className="card group mt-4 p-4 sm:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-heading">
            Saytdan darsda foydalanish: 4 qadam
            <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          {steps("mt-3 grid gap-3")}
        </details>
        {steps("mt-4 hidden gap-3 sm:grid sm:grid-cols-2")}
        <p className="mt-3 hidden text-sm text-ink-muted sm:block">
          Klaviatura: <kbd className="rounded border border-line px-1">←</kbd> <kbd className="rounded border border-line px-1">→</kbd>{" "}
          darslar orasida, <kbd className="rounded border border-line px-1">K</kbd> kalit,{" "}
          <kbd className="rounded border border-line px-1">F</kbd> ekran rejimi, <kbd className="rounded border border-line px-1">/</kbd> qidirish,{" "}
          <kbd className="rounded border border-line px-1">?</kbd> hammasi.
        </p>
      </section>

      <section className="only-known mt-10" aria-labelledby="about">
        <h2 id="about" className="font-serif text-2xl text-heading">
          Sayt haqida
        </h2>
        <p className="prose-text mt-3">{about}</p>
        {stats("mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4")}
      </section>
    </div>
  );
}
