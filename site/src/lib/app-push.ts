/** Notifications for the Android app (see /api/app/notifications). */
export type AppPush = { id: number; title: string; body: string; link: string; created_at: number };

/** A link the app may open: a path on this site or a full address on this site. */
export function isPushLink(link: string): boolean {
  // "//host" and "/\host" leave the site, so a path must not start with either.
  return /^(\/(?![/\\])|https:\/\/sat-math\.abenglish\.workers\.dev\/)[^\s<>"]{0,200}$/.test(link);
}

/** The newest few notifications after `since`, from the last week, oldest first. */
export function freshPushes(rows: AppPush[], since: number, nowMs: number): AppPush[] {
  const weekAgo = nowMs - 7 * 86_400_000;
  return rows
    .filter((row) => row.id > since && row.created_at >= weekAgo)
    .sort((a, b) => a.id - b.id)
    .slice(-5);
}
