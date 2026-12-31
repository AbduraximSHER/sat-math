import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";

/**
 * Lessons and tests are for signed-in students and the teacher only.
 *
 * A visitor who is not signed in (no valid student or admin session) is sent to the sign-in page
 * from every lesson and test page, and the APIs that hand out lesson and test questions answer 401.
 * The home page, the sign-in page, the admin panel and the app's own endpoints (lesson videos included) stay open.
 */
const PAGES = /^\/(dars|darslar|test|mashq|takrorlash|mini|varaq|diagnostika|daraja|formulalar|lugat|natijam|darsda)(\/|$)/;
const APIS = /^\/(api\/(bank|sat|diagnostic|placement)(\/|$)|search-index\.json$)/;

async function sha256(text: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function signedIn(request: NextRequest): Promise<boolean> {
  const database = await db();
  if (!database) return true; // no classroom database (local preview): there are no accounts to check
  for (const [cookie, kind] of [["sat_student", "student"], ["sat_admin", "admin"]] as const) {
    const token = request.cookies.get(cookie)?.value;
    if (!token || token.length !== 64) continue;
    const row = await database
      .prepare("SELECT 1 AS yes FROM sessions WHERE token_hash = ? AND kind = ? AND expires_at > ?")
      .bind(await sha256(token), kind, Date.now())
      .first<{ yes: number }>();
    if (row) return true;
  }
  return false;
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const page = PAGES.test(path);
  // The Android app checks lesson and SAT answers (POST /api/check, /api/sat) without a session, so only
  // the question lists are closed here; grading of tests is closed by the teacher's switch (lib/hold.ts).
  if (!page && !(APIS.test(path) && !(request.method === "POST" && path.startsWith("/api/sat")))) return NextResponse.next();
  if (await signedIn(request)) return NextResponse.next();
  if (!page) {
    return NextResponse.json(
      { error: "signed-out", message: "Darslar va testlarni ko'rish uchun sinfga kiring." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }
  const url = request.nextUrl.clone();
  url.pathname = "/kirish";
  url.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
  const response = NextResponse.redirect(url, 307);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: [
    "/(dars|darslar|test|mashq|takrorlash|mini|varaq|diagnostika|daraja|formulalar|lugat|natijam|darsda)/:path*",
    "/(dars|darslar|test|mashq|takrorlash|mini|varaq|diagnostika|daraja|formulalar|lugat|natijam|darsda)",
    "/api/(bank|sat|diagnostic|placement)/:path*",
    "/api/(bank|sat|diagnostic|placement)",
    "/search-index.json",
  ],
};
