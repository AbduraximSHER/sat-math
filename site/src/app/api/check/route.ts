import { NextRequest, NextResponse } from "next/server";
import { MAX_ANSWER_LENGTH, checkAnswer, type Verdict } from "@/lib/answer-check";
import { loadKeys } from "@/lib/keys";
import { NO_STORE } from "@/lib/teacher";
import { holdBlocks, holdResponse } from "@/lib/hold";

export const dynamic = "force-dynamic";

/**
 * Grade typed answers without revealing them.
 *
 * Bank item:  { "code": "2.6", "id": "014", "answer": "3/4" }  → Verdict
 *             add "reveal": true to also get the worked solution, but never with a
 *             correct one. The page offers it after two wrong tries.
 * Mini-test:  { "mini": true, "answers": { "1": "11/10", ... } } → { results: { "1": Verdict | {result: "blank"} }, solutions }
 *             The test is over once it is submitted, so every question that was not
 *             right comes back with its answer and worked solution, as on the full test.
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400, headers: NO_STORE });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "invalid body" }, { status: 400, headers: NO_STORE });
  }
  const keys = loadKeys();
  const input = body as Record<string, unknown>;

  if (input.mini === true) {
    if (await holdBlocks(request)) return holdResponse();
    const answers = input.answers;
    if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
      return NextResponse.json({ error: "answers required" }, { status: 400, headers: NO_STORE });
    }
    const given = answers as Record<string, unknown>;
    const results: Record<string, Verdict | { result: "blank" }> = {};
    const solutions: Record<string, { answer: string; analysisEn: string; analysisUz: string }> = {};
    for (const row of keys.mini) {
      const raw = given[String(row.number)];
      results[row.number] =
        typeof raw === "string" && raw.trim()
          ? checkAnswer(row.check, raw.slice(0, MAX_ANSWER_LENGTH + 1))
          : { result: "blank" };
      if (results[row.number].result !== "correct") {
        solutions[row.number] = { answer: row.answer, analysisEn: row.analysisEn, analysisUz: row.analysisUz };
      }
    }
    return NextResponse.json({ results, solutions }, { headers: NO_STORE });
  }

  const { code, id, answer, reveal } = input;
  if (typeof code !== "string" || typeof id !== "string" || typeof answer !== "string") {
    return NextResponse.json({ error: "code, id and answer are required" }, { status: 400, headers: NO_STORE });
  }
  const row = keys.lessons[code]?.bank.find((item) => item.id === id);
  if (!row) {
    return NextResponse.json({ error: "unknown item" }, { status: 404, headers: NO_STORE });
  }
  const verdict = checkAnswer(row.check, answer.slice(0, MAX_ANSWER_LENGTH + 1));
  if (reveal === true && verdict.result !== "correct") {
    const solution = { answer: row.answer, solutionEn: row.solutionEn, solutionUz: row.solutionUz };
    return NextResponse.json({ ...verdict, solution }, { headers: NO_STORE });
  }
  return NextResponse.json(verdict, { headers: NO_STORE });
}
