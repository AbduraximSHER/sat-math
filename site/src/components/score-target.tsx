"use client";

import { Flag } from "lucide-react";
import Link from "next/link";
import { useProgress } from "@/lib/progress";

/** One line on how a test score compares with the student's target score. */
export function ScoreTarget({ score, className = "" }: { score: number; className?: string }) {
  const { target } = useProgress();
  if (!target)
    return (
      <p className={`text-sm text-ink-muted ${className}`}>
        <Link href="/natijam#reja" className="font-semibold text-brand hover:underline">
          Maqsad ballingizni belgilang
        </Link>{" "}
        va har natijada unga qancha qolganini ko&apos;ring.
      </p>
    );
  const gap = target - score;
  return (
    <p className={`flex items-center gap-1.5 text-sm ${gap <= 0 ? "text-good" : "text-heading"} ${className}`}>
      <Flag className="size-4 shrink-0" aria-hidden />
      {gap <= 0 ? (
        <span>
          Maqsadingizga ({target}) yetdingiz, barakalla! Endi yuqoriroq maqsad qo&apos;yishingiz mumkin.
        </span>
      ) : (
        <span>
          Maqsadingiz {target}. Unga yetish uchun yana <strong className="tabular-nums">{gap}</strong> ball kerak.
        </span>
      )}
    </p>
  );
}
