import { NextRequest, NextResponse } from "next/server";
import { satPractice } from "@/lib/sat-practice";
import { satKeys } from "@/lib/sat-practice-keys";
import { NO_STORE } from "@/lib/teacher";

export const dynamic = "force-dynamic";

const MAX_IDS = 400;

/**
 * SAT-style practice questions, without answers.
 *   ?topic=slope        one question type
 *   ?domain=algebra     every type in one domain
 *   ?skill=2.6          every question for one lesson, for a test's weak skills
 *   ?ids=a,b,c          chosen questions, for "Xatolarim"
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const topic = params.get("topic");
  const domain = params.get("domain");
  const ids = params.get("ids");
  const skill = params.get("skill");
  let items = satPractice.items;
  if (topic) items = items.filter((item) => item.topic === topic);
  else if (domain) items = items.filter((item) => item.domain === domain);
  else if (skill) items = items.filter((item) => item.skill === skill);
  else if (ids !== null) {
    const wanted = new Set(ids.split(",").slice(0, MAX_IDS));
    items = items.filter((item) => wanted.has(item.id));
  } else return NextResponse.json({ error: "topic, domain, skill or ids required" }, { status: 400 });
  if ((topic || domain || skill) && !items.length) return NextResponse.json({ error: "unknown topic" }, { status: 404 });
  return NextResponse.json({ items }, { headers: { "Cache-Control": ids !== null ? "no-store" : "public, max-age=3600" } });
}

/**
 * Check one multiple-choice answer: { id, choice: "B" }.
 * The answer and worked solution come back with the verdict, as on a practice
 * question bank: the student has already committed to a choice.
 */
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400, headers: NO_STORE });
  }
  const id = typeof body?.id === "string" ? body.id : "";
  const choice = typeof body?.choice === "string" ? body.choice.trim().toUpperCase() : "";
  const key = satKeys[id];
  if (!key) return NextResponse.json({ error: "unknown question" }, { status: 404, headers: NO_STORE });
  if (!/^[A-D]$/.test(choice)) return NextResponse.json({ error: "choice must be A to D" }, { status: 400, headers: NO_STORE });
  return NextResponse.json(
    { result: choice === key.correct ? "correct" : "incorrect", ...key },
    { headers: NO_STORE },
  );
}
