"use client";

import { T } from "@/components/t";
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
          <T uz={"Maqsad ballingizni belgilang"} en={"Set your target score"} />
        </Link>{" "}
        <T uz={"va har natijada unga qancha qolganini ko'ring."} en={"and every result shows how far you are."} />
      </p>
    );
  const gap = target - score;
  return (
    <p className={`flex items-center gap-1.5 text-sm ${gap <= 0 ? "text-good" : "text-heading"} ${className}`}>
      <Flag className="size-4 shrink-0" aria-hidden />
      {gap <= 0 ? (
        <span>
          <T uz={"Maqsadingizga ("} en={"You reached your target ("} />{target}<T uz={") yetdingiz, barakalla! Endi yuqoriroq maqsad qo'yishingiz mumkin."} en={"), well done! You can set a higher one."} />
        </span>
      ) : (
        <span>
          <T uz={"Maqsadingiz"} en={"Your target"} />{" "}{target}<T uz={". Unga yetish uchun yana"} en={". To reach it you need"} />{" "}<strong className="tabular-nums">{gap}</strong>{" "}<T uz={"ball kerak."} en={"more points."} />
        </span>
      )}
    </p>
  );
}
