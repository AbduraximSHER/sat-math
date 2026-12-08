import { NextRequest, NextResponse } from "next/server";
import { findLesson } from "@/lib/guide";

/** The bank prompts of one lesson. Public: the lesson page shows them too. Never the answers. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code") ?? "";
  const found = findLesson(code);
  if (!found) return NextResponse.json({ error: "unknown lesson" }, { status: 404 });
  const { lesson } = found;
  return NextResponse.json(
    { code: lesson.code, titleUz: lesson.titleUz, bank: lesson.bank },
    { headers: { "Cache-Control": "public, max-age=3600" } },
  );
}
