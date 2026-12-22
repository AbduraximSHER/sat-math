import type { BankItem } from "@/lib/guide";

export const LEVELS = ["oson", "orta", "sat"] as const;
export type Level = (typeof LEVELS)[number];
export const LEVEL_LABEL: Record<Level, string> = { oson: "Oson", orta: "O'rta", sat: "SAT" };
export const COUNTS = [5, 10, 15, 20, 30, 40, 50, 80, 100, 150, 200] as const;
const MAX_COUNT = 200;

export type WorksheetSection = { code: string; titleUz: string; titleEn: string; items: BankItem[] };
type Source = { code: string; titleUz: string; titleEn: string; bank: BankItem[] };

/** Same seed, same order: a printed variant can be reproduced from its URL. */
export function shuffle<T>(items: T[], seed: number): T[] {
  let state = seed >>> 0;
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Split `total` as evenly as the caps allow; earlier places take the remainder. */
export function share(total: number, caps: number[]): number[] {
  const out = caps.map(() => 0);
  let left = Math.min(total, caps.reduce((sum, cap) => sum + cap, 0));
  while (left > 0) {
    for (let i = 0; i < caps.length && left > 0; i += 1) {
      if (out[i] < caps[i]) {
        out[i] += 1;
        left -= 1;
      }
    }
  }
  return out;
}

/** "oson,orta" → those levels in order. Nothing valid means every level. */
export function parseLevels(value: string | null | undefined): Level[] {
  const wanted = (value ?? "").split(",");
  const levels = LEVELS.filter((level) => wanted.includes(level));
  return levels.length ? levels : [...LEVELS];
}

export function parseCount(value: string | null | undefined): number {
  return Math.min(MAX_COUNT, Math.max(5, Math.floor(Number(value)) || 10));
}

/** The lessons from `from` to `to` in guide order, whichever way round they are given. */
export function lessonRange<T extends { code: string }>(lessons: T[], from: string, to: string | null | undefined): T[] {
  const start = Math.max(0, lessons.findIndex((lesson) => lesson.code === from));
  const found = lessons.findIndex((lesson) => lesson.code === to);
  const end = found < 0 ? start : found;
  return lessons.slice(Math.min(start, end), Math.max(start, end) + 1);
}

/** Questions spread evenly over the lessons and, inside each lesson, over the levels, easy first. */
export function pickWorksheet(lessons: Source[], levels: Level[], count: number, seed: number): WorksheetSection[] {
  const pools = lessons.map((lesson) =>
    levels.map((level) => {
      const pool = lesson.bank.filter((item) => item.level === level);
      return seed ? shuffle(pool, seed) : pool;
    }),
  );
  const perLesson = share(count, pools.map((byLevel) => byLevel.reduce((sum, pool) => sum + pool.length, 0)));
  return lessons
    .map(({ code, titleUz, titleEn }, index) => {
      const perLevel = share(perLesson[index], pools[index].map((pool) => pool.length));
      return { code, titleUz, titleEn, items: pools[index].flatMap((pool, i) => pool.slice(0, perLevel[i])) };
    })
    .filter((section) => section.items.length > 0);
}
