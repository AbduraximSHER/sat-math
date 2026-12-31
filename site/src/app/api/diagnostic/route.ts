import { NextRequest, NextResponse } from "next/server";
import { diagnosticItems } from "@/lib/diagnostic";
import { diagnosticKeys } from "@/lib/diagnostic-keys";
import { itemResult, readAnswers } from "@/lib/exam-grade";
import { NO_STORE } from "@/lib/teacher";
import { holdBlocks, holdResponse } from "@/lib/hold";

export const dynamic = "force-dynamic";

/** { form, answers } → { results }: each question graded, with its solution. */
export async function POST(request: NextRequest) {
  if (await holdBlocks(request)) return holdResponse();
  const body = (await request.json().catch(() => null)) as { form?: unknown; answers?: unknown } | null;
  const items = diagnosticItems(Number(body?.form));
  if (!body || !items) return NextResponse.json({ error: "unknown form" }, { status: 404, headers: NO_STORE });
  const answers = readAnswers(body.answers);
  const results = Object.fromEntries(items.map((item) => [item.id, itemResult(item, diagnosticKeys[item.id], answers[item.id] ?? "")]));
  return NextResponse.json({ results }, { headers: NO_STORE });
}
