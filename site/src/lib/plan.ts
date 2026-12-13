/**
 * Today's study plan, built from what the student already has on this device:
 * reviews that are due, the weakest lesson, the next lesson, a practice test
 * when the exam is near. Pure functions; the home page renders the result.
 */
import type { SkillRow } from "@/lib/insights";
import type { Progress } from "@/lib/progress-data";
import { daysUntil, dueReviews } from "@/lib/study";

export type PlanTask = {
  id: string;
  kind: "review" | "weak" | "next" | "test";
  title: string;
  detail: string;
  href: string;
  minutes: number;
  count?: number;
};

export type PlanInput = {
  progress: Progress;
  today: string;
  /** Weakest lessons first (see weakSkills). */
  weak: SkillRow[];
  /** Lesson codes in teaching order. */
  order: string[];
  titles: Record<string, string>;
  /** Day (YYYY-MM-DD) of the newest finished practice test, if any. */
  lastTestDay: string | null;
};

/** Reviews shown per day: more when the exam is close. */
export function reviewCap(left: number | null): number {
  return left !== null && left >= 0 && left <= 14 ? 25 : 15;
}

/**
 * The lesson to study next. The class may start in the middle of the course,
 * so follow the lesson the student opened last: that lesson if it is not done
 * yet, otherwise the first unfinished lesson after it, and only then the first
 * unfinished lesson from the start.
 */
export function nextLesson(progress: Progress, order: string[], titles: Record<string, string>, skip: Set<string> = new Set()): string | undefined {
  const open = (code: string) => !progress.done[code] && !skip.has(code) && Boolean(titles[code]);
  const at = progress.last ? order.indexOf(progress.last) : -1;
  if (at >= 0) {
    const after = order.slice(at).find(open);
    if (after) return after;
  }
  return order.find(open);
}

export function dailyPlan({ progress, today, weak, order, titles, lastTestDay }: PlanInput): PlanTask[] {
  const left = progress.examDate ? daysUntil(progress.examDate, today) : null;
  const tasks: PlanTask[] = [];

  const due = dueReviews(progress.review, today).length;
  const reviewCount = Math.min(due, reviewCap(left));
  if (reviewCount > 0)
    tasks.push({
      id: "review",
      kind: "review",
      title: `Takrorlash: ${reviewCount} ta savol`,
      detail: due > reviewCount ? `Jami ${due} ta navbatda; bugun eng eskilari.` : "Oldin xato qilgan savollaringiz qaytib keldi.",
      href: "/takrorlash",
      minutes: Math.max(2, Math.round(reviewCount * 0.75)),
      count: reviewCount,
    });

  const answeredToday = progress.days[today] ?? 0;
  const practiceCount = Math.min(20, Math.max(5, progress.goal - reviewCount - answeredToday));
  const weakLessons = weak.filter((row) => titles[row.code]).slice(0, left !== null && left >= 0 && left <= 21 ? 2 : 1);
  weakLessons.forEach((row) => {
    const count = weakLessons.length > 1 ? Math.ceil(practiceCount / 2) : practiceCount;
    tasks.push({
      id: `weak-${row.code}`,
      kind: "weak",
      title: `${row.code}-dars: ${titles[row.code]}`,
      detail: `Zaif mavzu (${Math.round(row.share * 100)}%). Moslashuvchan mashq: ${count} ta savol.`,
      href: `/mashq?dars=${row.code}&daraja=moslashuvchan`,
      minutes: Math.round(count * 1.5),
      count,
    });
  });

  const weakCodes = new Set(weakLessons.map((row) => row.code));
  const next = nextLesson(progress, order, titles, weakCodes);
  if (next && (left === null || left > 7))
    tasks.push({
      id: "next",
      kind: "next",
      title: `Yangi dars: ${next}. ${titles[next]}`,
      detail: progress.last === next ? "Davom eting: shu darsni ochgan edingiz." : "Oxirgi ochgan darsingizdan keyingi tugallanmagan dars.",
      href: `/dars/${next}`,
      minutes: 15,
    });

  const sinceTest = lastTestDay ? -daysUntil(lastTestDay, today) : null;
  const examNear = left !== null && left >= 0 && left <= 28;
  if ((examNear && (sinceTest === null || sinceTest >= 7)) || (left === null && Object.keys(progress.done).length >= 10 && (sinceTest === null || sinceTest >= 14)))
    tasks.push({
      id: "test",
      kind: "test",
      title: "To'liq amaliy test",
      detail: sinceTest === null ? "Hali test topshirmagansiz: ballingizni baholab ko'ring." : `Oxirgi test ${sinceTest} kun oldin edi.`,
      href: "/test",
      minutes: 70,
    });

  return tasks;
}
