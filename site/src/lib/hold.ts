import "server-only";
import type { NextRequest } from "next/server";
import { isAdmin, json } from "@/lib/auth";
import { db } from "@/lib/db";
import { HOLD_MESSAGE, holdOn } from "@/lib/test-lock";

/** True while the teacher's "close everything" switch is on and the request is not the teacher's. */
export async function holdBlocks(request: NextRequest): Promise<boolean> {
  const database = await db();
  if (!database) return false;
  if (!(await holdOn(database))) return false;
  return !(await isAdmin(request));
}

export const holdResponse = () => json({ error: "locked", hold: true, message: HOLD_MESSAGE }, 403);
