import type { NextRequest } from "next/server";
import { currentStudent, json, readJson } from "@/lib/auth";
import { readAnswers } from "@/lib/exam-grade";
import { gradePlacement, placementState, savePlacement } from "@/lib/placement-store";
import { holdBlocks, holdResponse } from "@/lib/hold";
import { HOLD_MESSAGE } from "@/lib/test-lock";

export const dynamic = "force-dynamic";

/**
 * GET   the signed-in student's last placement result and whether they may take the test (now or again).
 * POST  { answers }: grades what is answered so far and answers either { done: false, stage } (show that stage next)
 *       or { done: true, outcome, results } with every question's solution. A signed-in student's finished test
 *       is saved for the teacher; a student who already took it needs the teacher's permission to take it again.
 *       Visitors who are not signed in can take it; their result stays on their device.
 */
export async function GET(request: NextRequest) {
  const hold = await holdBlocks(request);
  const signedIn = await currentStudent(request);
  if (!signedIn) return json({ signedIn: false, ...(hold ? { hold: true, message: HOLD_MESSAGE } : {}) });
  const state = await placementState(signedIn.database, signedIn.student.id);
  return json({ signedIn: true, name: signedIn.student.name, latest: state.latest, canTake: hold ? false : state.canTake, ...(hold ? { hold: true, message: HOLD_MESSAGE } : {}) });
}

export async function POST(request: NextRequest) {
  if (await holdBlocks(request)) return holdResponse();
  const body = await readJson(request);
  if (!body) return json({ error: "json required" }, 400);
  const answers = readAnswers(body.answers);
  const signedIn = await currentStudent(request);
  if (signedIn && !(await placementState(signedIn.database, signedIn.student.id)).canTake) return json({ error: "taken" }, 409);
  const { step, results } = gradePlacement(answers);
  if (!step.done) return json({ done: false, stage: step.stage });
  const at = Date.now();
  if (signedIn) await savePlacement(signedIn.database, signedIn.student.id, step.outcome, answers, at);
  return json({ done: true, at, outcome: step.outcome, results, saved: Boolean(signedIn) });
}
