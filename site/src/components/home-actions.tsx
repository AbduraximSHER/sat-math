"use client";

import { BookOpen, LogIn, Printer } from "lucide-react";
import Link from "next/link";
import { ContinueButton, DiagnosticButton, PlacementButton } from "@/components/home-progress";
import { T } from "@/components/t";
import { useHold, useSignedIn } from "@/lib/account";

/** The first buttons on the home page: a visitor can only sign in, a student can start. */
export function HomeActions({ titles, order }: { titles: Record<string, string>; order: string[] }) {
  const { ready, signedIn } = useSignedIn();
  const closed = useHold().on;
  if (!ready) return <div className="mt-6 min-h-11" aria-hidden />;
  if (!signedIn)
    return (
      <>
        <div className="mt-6">
          <Link href="/kirish" className="btn-primary h-11 px-5 text-base">
            <LogIn className="size-5" aria-hidden />
            <T uz="Sinfga kirish" en="Join your class" />
          </Link>
        </div>
        <p className="mt-3 text-sm text-ink-muted">
          <T uz="Darslar va testlar o'qituvchingiz bergan sinf kodi bilan ochiladi." en="Lessons and tests open with the class code from your teacher." />
        </p>
      </>
    );
  return (
    <>
      <div className="mt-6 flex flex-wrap gap-3">
        {closed ? (
          <ContinueButton titles={titles} order={order} />
        ) : (
          <>
            <DiagnosticButton />
            <PlacementButton />
          </>
        )}
        <Link href="/darslar" className="btn h-11 px-4 text-base">
          <BookOpen className="size-5" aria-hidden /> <T uz="Darslar" en="Lessons" />
        </Link>
        {!closed && (
          <Link href="/varaq" className="btn hidden h-11 px-4 text-base sm:inline-flex">
            <Printer className="size-5" aria-hidden /> <T uz="Mashq varag'i" en="Worksheet" />
          </Link>
        )}
      </div>
      <p className="mt-3 text-sm text-ink-muted">
        {closed ? (
          <T uz="Darsni o'qing, misollarni ko'ring va oxiridagi savollarni yeching. Testlarni o'qituvchingiz ochadi." en="Read the lesson, follow the examples and solve the questions at the end. Your teacher opens the tests." />
        ) : <T
          uz="Diagnostika: 15 savol, qaysi darsdan boshlashni ko'rsatadi. Daraja testi: 4 bosqich, darajangizni (1–5) aniqlaydi, natija o'qituvchiga boradi."
          en="Diagnostic: 15 questions that show which lesson to start with. Level test: 4 stages that find your level (1–5); your teacher gets the result."
        />}
      </p>
    </>
  );
}

/** Home-page blocks whose links all need a signed-in visitor. */
export function ForStudents({ children }: { children: React.ReactNode }) {
  const { ready, signedIn } = useSignedIn();
  return ready && signedIn ? <>{children}</> : null;
}
