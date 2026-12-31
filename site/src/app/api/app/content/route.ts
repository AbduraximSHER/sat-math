import { NextRequest, NextResponse } from "next/server";
import guide from "../../../../../data/guide.json";
import sat from "../../../../../data/sat-practice.json";
import { exams as tests } from "@/lib/exam";
import { withFigureText } from "@/lib/exam-text";

/**
 * Lesson content for the Android app, so new lessons and questions reach phones without a new app.
 * Public, like the lesson pages themselves: it holds no answer keys (those stay in data/*-keys.json).
 *   GET /api/app/content                 → { guide, sat, exams } version of each part
 *   GET /api/app/content?part=guide&v=…  → { v, data }, or { v, same: true } when the phone already has it
 */
// The app shows text only, so a figure reaches it as a description inside the question.
const exams = withFigureText(tests);
const PARTS = { guide, sat, exams } as const;
type Part = keyof typeof PARTS;
const versions: Partial<Record<Part, Promise<string>>> = {};

function versionOf(part: Part): Promise<string> {
  const known = versions[part];
  if (known) return known;
  const next = crypto.subtle
    .digest("SHA-256", new TextEncoder().encode(JSON.stringify(PARTS[part])))
    .then((hash) => Array.from(new Uint8Array(hash).slice(0, 8), (byte) => byte.toString(16).padStart(2, "0")).join(""));
  versions[part] = next;
  return next;
}

// No caching: the app looks every time it opens, so a change on the site (even one comma) reaches it at once.
const CACHE = { "Cache-Control": "no-cache" };

export async function GET(request: NextRequest) {
  const part = request.nextUrl.searchParams.get("part");
  if (!part) {
    const [g, s, e] = await Promise.all([versionOf("guide"), versionOf("sat"), versionOf("exams")]);
    return NextResponse.json({ guide: g, sat: s, exams: e }, { headers: CACHE });
  }
  if (!(part in PARTS)) return NextResponse.json({ error: "unknown part" }, { status: 404 });
  const v = await versionOf(part as Part);
  if (request.nextUrl.searchParams.get("v") === v) return NextResponse.json({ v, same: true }, { headers: CACHE });
  return NextResponse.json({ v, data: PARTS[part as Part] }, { headers: CACHE });
}
