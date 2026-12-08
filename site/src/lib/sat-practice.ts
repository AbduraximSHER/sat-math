import "server-only";
import raw from "../../data/sat-practice.json";
import type { Domain } from "@/lib/exam";
import type { Choice } from "@/lib/guide";

export type SatTopic = { id: string; domain: Domain; en: string; uz: string };

export type SatItem = {
  id: string;
  topic: string;
  domain: Domain;
  /** The lesson that teaches this skill, e.g. "2.6". */
  skill: string;
  level: 1 | 2 | 3;
  promptEn: string;
  promptUz: string;
  choices: Choice[];
};

/** The public practice set: prompts and choices, never the answers. Read on the server and sent by topic. */
export const satPractice = raw as { levels: number; topics: SatTopic[]; items: SatItem[] };

export function satTopics() {
  const counts: Record<string, number> = {};
  for (const item of satPractice.items) counts[item.topic] = (counts[item.topic] ?? 0) + 1;
  return satPractice.topics.map((topic) => ({ ...topic, count: counts[topic.id] ?? 0 }));
}
