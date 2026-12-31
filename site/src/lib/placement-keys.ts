import "server-only";
import raw from "../../data/placement-keys.json";
import type { ExamKey } from "@/lib/exam-keys";

export const placementKeys = raw as Record<string, ExamKey>;
