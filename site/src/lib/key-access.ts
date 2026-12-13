import "server-only";
import type { NextRequest } from "next/server";
import { isAdmin } from "@/lib/auth";
import { teacherUnlocked } from "@/lib/teacher";

/**
 * Who may see answers and worked solutions of the key.
 *
 * The signed-in admin, or a browser that entered the TEACHER_PIN when one is
 * set. Everyone else is a student: the bank grades their answers without the key.
 */
export async function canSeeKeys(request: NextRequest): Promise<boolean> {
  if (await teacherUnlocked(request)) return true;
  return isAdmin(request);
}
