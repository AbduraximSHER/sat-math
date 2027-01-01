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
  kind: "placement" | "review" | "gap" | "weak" | "next" | "test";
  title: string;
  detail: string;
  href: string;
  minutes: number;
  count?: number;
  /** The same title and detail for the English interface. */
  en: { title: string; detail: string };
};

export type PlanInput = {
  progress: Progress;
  today: string;
  /** Weakest lessons first (see weakSkills). */
  weak: SkillRow[];
  /** Lesson codes in teaching order. */
  order: string[];
  titles: Record<string, string>;
  titlesEn?: Record<string, string>;
  /** Day (YYYY-MM-DD) of the newest finished practice test, if any. */
  lastTestDay: string | null;
  /** The teacher keeps every test closed (lib/test-lock.ts): plan only what opens, the lessons themselves. */
  closed?: boolean;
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

/** Solved bank questions after which a lesson missed in the level test no longer counts as a gap. */
const GAP_SOLVED = 8;

/**
 * Lessons missed in the level test and not covered since: the one to start from, then the earlier
 * ones to revise. An older diagnostic result counts only for a student who has not taken the level test.
 */
export function openGaps(progress: Progress, order: string[]): string[] {
  const skills = progress.diagnostic?.skills ?? {};
  const solved = (code: string) => Object.values(progress.bank[code] ?? {}).filter((status) => status === "ok").length;
  const missed = progress.placement ? [progress.placement.start, ...progress.placement.review] : order.filter((code) => skills[code] === 0);
  return missed.filter((code): code is string => code !== null && order.includes(code) && !progress.done[code] && solved(code) < GAP_SOLVED);
}

/** Nothing answered and no lesson covered yet: we do not know where this student stands. */
export function isNewcomer(progress: Progress): boolean {
  return !progress.placement && !progress.diagnostic && !progress.last && [progress.done, progress.bank, progress.sat, progress.review, progress.days].every((rows) => Object.keys(rows).length === 0);
}

export function dailyPlan({ progress, today, weak, order, titles, titlesEn = titles, lastTestDay, closed = false }: PlanInput): PlanTask[] {
  const left = progress.examDate ? daysUntil(progress.examDate, today) : null;
  const tasks: PlanTask[] = [];

  if (!closed && isNewcomer(progress) && !lastTestDay)
    tasks.push({
      id: "placement",
      kind: "placement",
      title: "Daraja aniqlash testi",
      detail: "Darajangiz va qaysi darsdan boshlash chiqadi. Natija o'qituvchiga boradi.",
      en: { title: "Level test", detail: "Shows your level and the lesson to start with. Your teacher gets the result." },
      href: "/daraja",
      minutes: 25,
    });

  const due = dueReviews(progress.review, today).length;
  const reviewCount = closed ? 0 : Math.min(due, reviewCap(left));
  if (reviewCount > 0)
    tasks.push({
      id: "review",
      kind: "review",
      title: `Takrorlash: ${reviewCount} ta savol`,
      detail: due > reviewCount ? `Jami ${due} ta navbatda; bugun eng eskilari.` : "Oldin xato qilgan savollaringiz qaytib keldi.",
      en: {
        title: `Review: ${reviewCount} questions`,
        detail: due > reviewCount ? `${due} waiting; the oldest today.` : "Questions you missed before are back.",
      },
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
      detail: closed ? `Zaif mavzu (${Math.round(row.share * 100)}%). Dars oxiridagi savollardan ${count} ta.` : `Zaif mavzu (${Math.round(row.share * 100)}%). Moslashuvchan mashq: ${count} ta savol.`,
      en: { title: `Lesson ${row.code}: ${titlesEn[row.code]}`, detail: closed ? `Weak topic (${Math.round(row.share * 100)}%). Do ${count} questions at the end of the lesson.` : `Weak topic (${Math.round(row.share * 100)}%). Adaptive practice: ${count} questions.` },
      href: closed ? `/dars/${row.code}#bank` : `/mashq?dars=${row.code}&daraja=moslashuvchan`,
      minutes: Math.round(count * 1.5),
      count,
    });
  });

  const weakCodes = new Set(weakLessons.map((row) => row.code));
  const gap = openGaps(progress, order).find((code) => titles[code] && !weakCodes.has(code));
  if (gap && weakLessons.length === 0) {
    weakCodes.add(gap);
    tasks.push({
      id: "gap",
      kind: "gap",
      title: `${gap}-dars: ${titles[gap]}`,
      detail: "Daraja testida shu mavzuda xato bo'lgan. Darsni o'qib, mashq qiling.",
      en: { title: `Lesson ${gap}: ${titlesEn[gap]}`, detail: "You missed this topic in the level test. Read the lesson and practise." },
      href: `/dars/${gap}`,
      minutes: 20,
    });
  }
  const next = nextLesson(progress, order, titles, weakCodes);
  // After the level test the first gap is the next lesson, until the student has a lesson of their own going.
  if (next && (left === null || left > 7) && !(gap && !progress.last))
    tasks.push({
      id: "next",
      kind: "next",
      title: `Yangi dars: ${next}. ${titles[next]}`,
      detail: progress.last === next ? "Davom eting: shu darsni ochgan edingiz." : !progress.last ? "Kursdagi birinchi tugallanmagan dars." : "Oxirgi ochgan darsingizdan keyingi tugallanmagan dars.",
      en: {
        title: `New lesson: ${next}. ${titlesEn[next]}`,
        detail: progress.last === next ? "Carry on: you opened this lesson." : !progress.last ? "The first unfinished lesson in the course." : "The next unfinished lesson after your last one.",
      },
      href: `/dars/${next}`,
      minutes: 15,
    });

  const sinceTest = lastTestDay ? -daysUntil(lastTestDay, today) : null;
  const examNear = left !== null && left >= 0 && left <= 28;
  if (closed) return tasks;
  if ((examNear && (sinceTest === null || sinceTest >= 7)) || (left === null && Object.keys(progress.done).length >= 10 && (sinceTest === null || sinceTest >= 14)))
    tasks.push({
      id: "test",
      kind: "test",
      title: "To'liq amaliy test",
      detail: sinceTest === null ? "Hali test topshirmagansiz: ballingizni baholab ko'ring." : `Oxirgi test ${sinceTest} kun oldin edi.`,
      en: { title: "Full practice test", detail: sinceTest === null ? "You have not taken one yet: estimate your score." : `Your last test was ${sinceTest} days ago.` },
      href: "/test",
      minutes: 70,
    });

  return tasks;
}
