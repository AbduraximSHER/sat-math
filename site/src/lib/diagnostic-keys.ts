import "server-only";
import raw from "../../data/diagnostic-keys.json";
import type { ExamKey } from "@/lib/exam-keys";

export const diagnosticKeys = raw as Record<string, ExamKey>;
