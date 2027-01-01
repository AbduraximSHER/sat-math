import { T } from "@/components/t";
import type { Metadata } from "next";
import { StudentLogin } from "@/components/student-login";
import { allLessons } from "@/lib/guide";

export const metadata: Metadata = {
  title: "Sinfga kirish",
  description: "Sinf kodi, ism va PIN bilan kiring: natijalar akkauntda saqlanadi va o'qituvchiga ko'rinadi.",
  alternates: { canonical: "/kirish" },
  robots: { index: false },
};

export default function SignInPage() {
  const order = allLessons().map(({ lesson }) => lesson.code);
  const titles = Object.fromEntries(allLessons().map(({ lesson }) => [lesson.code, lesson.titleUz]));
  return (
    <div className="reading mx-auto max-w-3xl">
      <h1 className="font-serif text-[2.1rem] leading-tight text-heading sm:text-[2.5rem]">
        <T uz="Sinfga kirish" en="Join your class" />
      </h1>
      <p className="prose-text mt-2 text-ink-muted">
        <T
          uz="O'qituvchingiz bergan sinf kodi bilan kiring. Natijalar, test ballari va topshiriqlar akkauntda saqlanadi: boshqa qurilmada ham davom ettirasiz."
          en="Use the class code from your teacher. Results, test scores and assignments are saved to your account, so you can continue on another device."
        />
      </p>
      <p className="prose-text mt-2 text-ink-muted">
        <T uz="Darslar va testlar faqat sinfga kirgan o'quvchiga ko'rinadi." en="Only students who have joined a class can see lessons and tests." />
      </p>
      <StudentLogin titles={titles} order={order} />
    </div>
  );
}
