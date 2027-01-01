import { ChevronDown, ClipboardCheck, KeyRound, PenLine, Target } from "lucide-react";
import { ForStudents, HomeActions } from "@/components/home-actions";
import { T } from "@/components/t";
import { SignedInOnly } from "@/components/hold-gate";
import { ContinueButton, KnownSync, StudentPanel, UnitLink, UnitProgress } from "@/components/home-progress";
import { StudyToday } from "@/components/study-today";
import { TodayPlan } from "@/components/today-plan";
import { AssignmentsPanel } from "@/components/account";
import { exams } from "@/lib/exam";
import { guide } from "@/lib/guide";
import { satPractice } from "@/lib/sat-practice";

const FACTS = [
  { value: "2", label: "modul", labelEn: "modules" },
  { value: "44", label: "savol", labelEn: "questions" },
  { value: "70", label: "daqiqa", labelEn: "minutes" },
  { value: "Desmos", label: "har savolda", labelEn: "on every question" },
  { value: "0", label: "noto'g'ri javob jarimasi", labelEn: "penalty for wrong answers" },
];

const STEPS = [
  {
    icon: Target,
    title: "Maqsaddan boshlang",
    titleEn: "Start with the goal",
    body: "Darsni o'zbekcha maqsad bilan oching. Til tugmasi (UZ / EN) kerakli tilni qoldiradi.",
    bodyEn: "Open the lesson with its goal. The language button (UZ / EN) keeps the language you need.",
  },
  {
    icon: PenLine,
    title: "Misolni qadamma-qadam",
    titleEn: "Work an example step by step",
    body: "Foundation misolni doskada yeching. «Qadamma-qadam» tugmasi qadamlarni birma-bir ochadi.",
    bodyEn: "Solve the Foundation example on the board. The step button reveals one step at a time.",
  },
  {
    icon: KeyRound,
    title: "Kalit faqat sizga",
    titleEn: "The key is only for you",
    body: "Javob kaliti admin parolingiz bilan ochiladi. Ekranni sinfga ko'rsatishdan oldin uni qulf tugmasi bilan yoping: yopiq kalitda javoblar sahifaga yuklanmaydi.",
    bodyEn: "The answer key opens with your admin password. Close it with the lock button before you show the screen: while it is closed, answers are not loaded into the page.",
  },
  {
    icon: ClipboardCheck,
    title: "O'quvchi o'zi tekshiradi",
    titleEn: "Students check themselves",
    body: "Har darsda 100 ta bank savoli. O'quvchi javob yozadi, sayt to'g'ri-noto'g'rini aytadi, kalitni ochmaydi.",
    bodyEn: "Every lesson has 100 practice questions. The student types an answer and the site says right or wrong without opening the key.",
  },
];

export default function HomePage() {
  const titles = Object.fromEntries(guide.units.flatMap((unit) => unit.lessons.map((lesson) => [lesson.code, lesson.titleUz])));
  const titlesEn = Object.fromEntries(guide.units.flatMap((unit) => unit.lessons.map((lesson) => [lesson.code, lesson.titleEn])));
  const order = guide.units.flatMap((unit) => unit.lessons.map((lesson) => lesson.code));
  const satSkill = Object.fromEntries(satPractice.items.map((item) => [item.id, item.skill]));
  const totalLessons = guide.units.reduce((sum, unit) => sum + unit.lessons.length, 0);
  const bankTotal = guide.units.reduce((sum, unit) => sum + unit.lessons.reduce((inner, lesson) => inner + lesson.bank.length, 0), 0);
  const STATS = [
    { value: String(totalLessons), label: "dars, ikki tilda", labelEn: "lessons in two languages" },
    { value: String(exams.forms.length), label: "to'liq amaliy test", labelEn: "full practice tests" },
    { value: String(satPractice.items.length), label: "SAT uslubidagi savol", labelEn: "SAT-style questions" },
    { value: bankTotal.toLocaleString("en-US").replace(/,/g, " "), label: "dars bank savoli", labelEn: "lesson practice questions" },
  ];

  const about = (
    <T
      uz={`SAT Math'ga o'zingiz tayyorlaning: ${totalLessons} ta dars ikki tilda, tushuntirish, yechilgan misollar va har darsda 100 ta mashq savoli. Kasrlarni qo'shish, ayirish, ko'paytirish va bo'lishni bilsangiz, boshlay olasiz.`}
      en={`Prepare for SAT Math: ${totalLessons} lessons in two languages, with explanations, worked examples and 100 practice questions per lesson. If you can add, subtract, multiply and divide fractions, you can start.`}
    />
  );
  const stats = (className: string, boxed = true) => (
    <dl className={className} aria-label="Saytda nima bor">
      {STATS.map((stat) => (
        <div key={stat.label} className={`flex flex-col ${boxed ? "rounded-xl border border-line bg-surface-2 px-3 py-2" : "py-1"}`}>
          <dt className="order-2 text-xs leading-snug text-ink-muted"><T uz={stat.label} en={stat.labelEn} />
          </dt>
          <dd className="order-1 font-serif text-2xl leading-tight tabular-nums text-heading">{stat.value}</dd>
        </div>
      ))}
    </dl>
  );

  const steps = (className: string) => (
    <div className={className}>
      {STEPS.map(({ icon: Icon, title, titleEn, body, bodyEn }, index) => (
        <div key={title} className="card flex gap-4 p-4">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-say-bg text-brand">
            <Icon className="size-5" aria-hidden />
          </span>
          <div>
            <p className="font-semibold text-heading">
              {index + 1}. <T uz={title} en={titleEn} />
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink">
              <T uz={body} en={bodyEn} />
            </p>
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
            <h1 className="font-serif text-5xl leading-[1.05] text-heading sm:text-6xl">SAT Math</h1>
            <p className="mt-2 font-serif text-2xl text-ink-muted">
              <T uz="O'quvchi va o'qituvchi uchun" en="For students and teachers" />
            </p>
            <HomeActions titles={titles} order={order} />
            <p className="prose-text mt-6 max-w-2xl">{about}</p>
          </div>
          {stats("grid grid-cols-2 gap-2 md:grid-cols-1", false)}
        </div>
      </section>

      <ForStudents>
        <section className="mt-6" aria-labelledby="student">
          <h2 id="student" className="only-new mt-4 font-serif text-2xl text-heading">
            <T uz="O'quvchi uchun" en="For students" />
          </h2>
          <TodayPlan satSkill={satSkill} titles={titles} titlesEn={titlesEn} order={order} />
          <AssignmentsPanel />
          <div className="only-known">
            <StudyToday />
          </div>
          <StudentPanel titles={titles} />
        </section>
      </ForStudents>

      <section className="mt-10" aria-labelledby="units">
        <h2 id="units" className="font-serif text-2xl text-heading"><T uz="Bo'limlar" en="Units" /></h2>
        <SignedInOnly>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-4">
          {guide.units.map((unit) => (
            <UnitLink key={unit.code} href={`/dars/${unit.lessons[0].code}`}>
              <p className="text-xs font-bold tracking-wide text-brand">
                <T uz={`${unit.code}-BO'LIM · ${unit.lessons.length} DARS`} en={`UNIT ${unit.code} · ${unit.lessons.length} LESSONS`} />
              </p>
              <p className="mt-1 font-serif text-lg leading-snug text-heading sm:text-xl"><T uz={unit.titleUz} en={unit.titleEn} />
              </p>
              <p lang="en" className="lang-both hidden text-sm italic text-ink-muted sm:block">
                {unit.titleEn}
              </p>
              <UnitProgress codes={unit.lessons.map((lesson) => lesson.code)} />
            </UnitLink>
          ))}
        </div>
        </SignedInOnly>
      </section>

      <section className="mt-10" aria-labelledby="exam">
        <h2 id="exam" className="font-serif text-2xl text-heading"><T uz="Imtihon" en="The exam" /></h2>
        <dl className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3">
          {FACTS.map((fact) => (
            <div key={fact.label} className="card flex flex-col px-3 py-2.5 sm:px-4 sm:py-3">
                            <dd className="font-serif text-2xl text-heading">{fact.value}</dd>
              <dt className="order-last text-sm leading-snug text-ink-muted">
                <T uz={fact.label} en={fact.labelEn} />
              </dt>
            </div>
          ))}
        </dl>
        <p className="mt-4 rounded-xl border border-line-brand bg-say-bg px-4 py-3 text-[0.97rem] leading-relaxed">
          <T
            uz={<><strong>Nuqta — o&apos;nli kasr belgisi.</strong> 3.5 — uch butun besh o&apos;ndan. 3,500 — uch ming besh yuz. Javob maydonida 3,5 yozilsa, sayt buni eslatadi.</>}
            en={<><strong>A dot marks decimals.</strong> 3.5 is three and a half. 3,500 is three thousand five hundred. If you type 3,5 the site reminds you.</>}
          />
        </p>
      </section>

      <section className="mt-10" aria-labelledby="class">
        <h2 id="class" className="font-serif text-2xl text-heading"><T uz="O'qituvchi uchun: sinfda" en="For teachers: in class" /></h2>
        <details className="card group mt-4 p-4 sm:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-heading">
            <T uz="Saytdan darsda foydalanish: 4 qadam" en="Using the site in a lesson: 4 steps" />
            <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          {steps("mt-3 grid gap-3")}
        </details>
        {steps("mt-4 hidden gap-3 sm:grid sm:grid-cols-2")}
        <p className="mt-3 hidden text-sm text-ink-muted sm:block">
          <T uz={"Klaviatura:"} en={"Keyboard:"} />{" "}<kbd className="rounded border border-line px-1">←</kbd> <kbd className="rounded border border-line px-1">→</kbd>{" "}
          <T uz={"darslar orasida,"} en={"between lessons,"} />{" "}<kbd className="rounded border border-line px-1">K</kbd>{" "}<T uz={"kalit,"} en={"key,"} />{" "}
          <kbd className="rounded border border-line px-1">F</kbd>{" "}<T uz={"ekran rejimi,"} en={"screen mode,"} />{" "}<kbd className="rounded border border-line px-1">/</kbd>{" "}<T uz={"qidirish,"} en={"search,"} />{" "}
          <kbd className="rounded border border-line px-1">?</kbd>{" "}<T uz={"hammasi."} en={"all shortcuts."} />
        </p>
      </section>

      <section className="only-known mt-10" aria-labelledby="about">
        <h2 id="about" className="font-serif text-2xl text-heading"><T uz="Sayt haqida" en="About the site" /></h2>
        <p className="prose-text mt-3">{about}</p>
        {stats("mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4")}
      </section>
    </div>
  );
}
