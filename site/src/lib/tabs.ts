/**
 * Phone navigation rules, as pure functions: which tab a page belongs to, what
 * a tap does, and when the bar shrinks. The components only wire these up.
 */

export type TabId = "home" | "lessons" | "practice" | "review" | "more";

export const TAB_ROOT: Record<Exclude<TabId, "more">, string> = {
  home: "/",
  lessons: "/darslar",
  practice: "/mashq",
  review: "/takrorlash",
};

const under = (path: string, root: string) => path === root || path.startsWith(`${root}/`);

const MORE = ["/diagnostika", "/test", "/mini", "/natijam", "/formulalar", "/lugat", "/varaq"];

export function tabOf(path: string): TabId | null {
  if (path === "/") return "home";
  if (under(path, "/darslar") || under(path, "/dars")) return "lessons";
  if (under(path, "/mashq")) return "practice";
  if (under(path, "/takrorlash")) return "review";
  return MORE.some((root) => under(path, root)) ? "more" : null;
}

export type Place = { url: string; y: number };
export type Places = Partial<Record<TabId, Place>>;

/** Keep only entries that really belong to their tab; storage can hold anything. */
export function cleanPlaces(input: unknown): Places {
  const places: Places = {};
  if (!input || typeof input !== "object") return places;
  for (const [id, value] of Object.entries(input as Record<string, unknown>)) {
    const place = value as Partial<Place> | null;
    if (!place || typeof place.url !== "string" || !Number.isFinite(place.y)) continue;
    if (!place.url.startsWith("/") || tabOf(place.url.split("?")[0]) !== id) continue;
    places[id as TabId] = { url: place.url, y: Math.max(0, place.y as number) };
  }
  return places;
}

export type TapResult = { kind: "top" } | { kind: "go"; url: string; y: number } | { kind: "none" };

/**
 * Another tab: go back to where the reader left it. The open tab: first scroll to
 * the top, and from the top return to the tab's first page.
 */
export function tapTab(tab: Exclude<TabId, "more">, path: string, y: number, places: Places): TapResult {
  const root = TAB_ROOT[tab];
  if (tabOf(path) !== tab) return { kind: "go", ...(places[tab] ?? { url: root, y: 0 }) };
  if (y > 8) return { kind: "top" };
  return path === root ? { kind: "none" } : { kind: "go", url: root, y: 0 };
}

export type BarState = { compact: boolean; anchor: number };

const STEP = 24;

/** Shrink after a short scroll down, grow back on any scroll up and at both ends of the page. */
export function nextBar(bar: BarState, y: number, max: number): BarState {
  if (y < 80 || y > max - 40) return { compact: false, anchor: y };
  if (bar.compact) {
    const anchor = Math.max(bar.anchor, y);
    return anchor - y > STEP ? { compact: false, anchor: y } : { compact: true, anchor };
  }
  const anchor = Math.min(bar.anchor, y);
  return y - anchor > STEP ? { compact: true, anchor: y } : { compact: false, anchor };
}

export function badgeText(count: number): string {
  return count > 99 ? "99+" : String(count);
}
