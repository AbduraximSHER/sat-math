"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { useHold, useSignedIn } from "@/lib/account";
import { HOLD_MESSAGE } from "@/lib/test-lock";

/** The notice a student sees while the teacher keeps every test and assignment closed. */
export function HoldNotice({ className = "mt-6" }: { className?: string }) {
  return (
    <div className={`card space-y-3 p-6 text-center ${className}`} role="status">
      <Lock className="mx-auto size-8 text-ink-muted" aria-hidden />
      <p className="font-semibold text-heading">Testlar hozircha yopiq</p>
      <p className="text-ink">{HOLD_MESSAGE}</p>
      <p className="text-sm">
        <Link href="/darslar" className="text-brand underline">
          Darslarga o&apos;tish
        </Link>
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
  if (!hold.ready) return <p className="mt-8 text-ink-muted">Yuklanmoqda…</p>;
  if (hold.on) return <HoldNotice />;
  return <>{children}</>;
}

/** Shows lessons and test lists only to a signed-in student or the teacher; visitors get a sign-in link. */
export function SignedInOnly({ children, compact = false }: { children: React.ReactNode; compact?: boolean }) {
  const { ready, signedIn } = useSignedIn();
  if (!ready) return null;
  if (signedIn) return <>{children}</>;
  return (
    <p className={`rounded-lg border border-line bg-surface ${compact ? "px-3 py-2.5 text-xs" : "card mt-4 p-4 text-sm"} text-ink-muted`}>
      Darslar va testlarni ko&apos;rish uchun{" "}
      <Link href="/kirish" className="font-semibold text-brand underline">
        sinfga kiring
      </Link>
      .
    </p>
  );
}
