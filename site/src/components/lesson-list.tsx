"use client";

import { CheckCircle2, ChevronRight, Lock } from "lucide-react";
import Link from "next/link";
import { useProgress } from "@/lib/progress";
import { useGate } from "@/lib/use-gate";

export function LessonList({ lessons }: { lessons: { code: string; titleUz: string; titleEn: string }[] }) {
  const progress = useProgress();
  const { locked } = useGate();
  return (
    <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
      {lessons.map((lesson) => (
        <li key={lesson.code}>
          <Link href={`/dars/${lesson.code}`} className="flex min-h-13 items-center gap-3 px-4 py-2.5 hover:bg-hover">
            <span className="w-9 shrink-0 font-semibold tabular-nums text-brand">{lesson.code}</span>
            <span className="min-w-0 flex-1 leading-snug">
              <span className="block font-medium text-ink">{lesson.titleUz}</span>
              <span lang="en" className="lang-en block text-sm text-ink-muted italic">
                {lesson.titleEn}
              </span>
            </span>
            {progress.last === lesson.code && <span className="chip shrink-0">oxirgi</span>}
            {locked(lesson.code) ? (
              <Lock className="size-4 shrink-0 text-ink-muted" aria-label="yopiq" />
            ) : progress.done[lesson.code] ? (
              <CheckCircle2 className="size-5 shrink-0 text-good" aria-label="o'tilgan" />
            ) : (
              <ChevronRight className="size-4 shrink-0 text-ink-muted" aria-hidden />
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
