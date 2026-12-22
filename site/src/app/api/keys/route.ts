import { NextRequest, NextResponse } from "next/server";
import { loadKeys, publicLessonKeys, publicMiniKeys } from "@/lib/keys";
import { canSeeKeys } from "@/lib/key-access";
import { NO_STORE } from "@/lib/teacher";

export const dynamic = "force-dynamic";

/** Answers and solutions. Sent only to the teacher (admin session or PIN), never cached. */
export async function GET(request: NextRequest) {
  if (!(await canSeeKeys(request))) {
    return NextResponse.json({ error: "pin" }, { status: 401, headers: NO_STORE });
  }

  const code = request.nextUrl.searchParams.get("code");
  const mini = request.nextUrl.searchParams.get("mini");
  const keys = loadKeys();

  if (mini === "1" || mini === "true") {
    return NextResponse.json({ mini: publicMiniKeys(keys.mini) }, { headers: NO_STORE });
  }

  // Just the answers of several lessons, for a worksheet: ?codes=1.7,1.8
  const codes = request.nextUrl.searchParams.get("codes");
  if (codes) {
    const answers = Object.fromEntries(
      codes
        .split(",")
        .filter((item) => Object.hasOwn(keys.lessons, item))
        .map((item) => [item, Object.fromEntries(keys.lessons[item].bank.map((row) => [row.id, row.answer]))]),
    );
    return NextResponse.json({ answers }, { headers: NO_STORE });
  }

  if (!code) {
    return NextResponse.json({ error: "code required" }, { status: 400, headers: NO_STORE });
  }

  const lesson = keys.lessons[code];
  if (!lesson) {
    return NextResponse.json({ error: "unknown lesson" }, { status: 404, headers: NO_STORE });
  }

  return NextResponse.json({ code, ...publicLessonKeys(lesson) }, { headers: NO_STORE });
}
