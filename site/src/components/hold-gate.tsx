"use client";

import { T } from "@/components/t";
import { Lock } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useHold, useSignedIn } from "@/lib/account";
import { HOLD_MESSAGE, HOLD_MESSAGE_EN } from "@/lib/test-lock";

const noSubscribe = () => () => {};

/** The notice a student sees while the teacher keeps every test and assignment closed. */
export function HoldNotice({ className = "mt-6" }: { className?: string }) {
  // Sent here for one lesson's questions (/mashq?dars=2.6): the same questions stay open inside the lesson.
  const code = useSyncExternalStore(noSubscribe, () => new URLSearchParams(window.location.search).get("dars"), () => null);
  const lesson = code && /^\d\.\d{1,2}$/.test(code) ? code : null;
  return (
    <div className={`card space-y-3 p-6 text-center ${className}`} role="status">
      <Lock className="mx-auto size-8 text-ink-muted" aria-hidden />
      <p className="font-semibold text-heading"><T uz="Testlar hozircha yopiq" en="Tests are closed for now" /></p>
      <p className="text-ink"><T uz={HOLD_MESSAGE} en={HOLD_MESSAGE_EN} /></p>
      <p className="text-sm">
        {lesson ? (
          <Link href={`/dars/${lesson}#bank`} className="btn-primary h-10 px-4">
            <T uz={`${lesson}-dars savollari ochiq: o'tish`} en={`Lesson ${lesson} questions are open: go`} />
          </Link>
        ) : (
          <Link href="/darslar" className="text-brand underline">
            <T uz="Darslar va ulardagi savollar ochiq: darslarga o'tish" en="Lessons and their questions are open: go to lessons" />
          </Link>
        )}
      </p>
    </div>
  );
}

/**
 * Shows the page only when tests are open to this visitor. While the teacher's "close everything" switch
 * is on, a student sees the notice instead; the server refuses grading as well (lib/hold.ts).
 */
export function HoldGate({ children }: { children: React.ReactNode }) {
  const hold = useHold();
  if (!hold.ready) return <p className="mt-8 text-ink-muted"><T uz={"Yuklanmoqda…"} en={"Loading…"} /></p>;
  if (hold.on) return <HoldNotice />;
  return <>{children}</>;
}

/** Links to pages the teacher's "close everything" switch closes: hidden while it is on, `instead` takes their place. */
export function WhenOpen({ children, instead = null }: { children: React.ReactNode; instead?: React.ReactNode }) {
  return <>{useHold().on ? instead : children}</>;
}

/** Shows lessons and test lists only to a signed-in student or the teacher; visitors get a sign-in link. */
export function SignedInOnly({ children, compact = false }: { children: React.ReactNode; compact?: boolean }) {
  const { ready, signedIn } = useSignedIn();
  if (!ready) return null;
  if (signedIn) return <>{children}</>;
  return (
    <p className={`rounded-lg border border-line bg-surface ${compact ? "px-3 py-2.5 text-xs" : "card mt-4 p-4 text-sm"} text-ink-muted`}>
      <T uz="Darslar va testlarni ko'rish uchun" en="To see lessons and tests," />{" "}
      <Link href="/kirish" className="font-semibold text-brand underline">
        <T uz="sinfga kiring" en="join your class" />
      </Link>
      .
    </p>
  );
}
