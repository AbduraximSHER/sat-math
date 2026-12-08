import "server-only";
import raw from "../../data/sat-practice-keys.json";

export type SatKey = { correct: string; answer: string; solutionEn: string; solutionUz: string };

export const satKeys = raw as Record<string, SatKey>;
