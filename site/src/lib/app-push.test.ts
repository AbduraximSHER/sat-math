import { describe, expect, it } from "vitest";
import { freshPushes, isPushLink } from "./app-push";

describe("app push", () => {
  it("accepts only links on this site", () => {
    expect(isPushLink("/mashq")).toBe(true);
    expect(isPushLink("https://sat-math.abenglish.workers.dev/dars/1")).toBe(true);
    expect(isPushLink("https://evil.example/")).toBe(false);
    expect(isPushLink("javascript:alert(1)")).toBe(false);
    expect(isPushLink("//evil.com")).toBe(false);
    expect(isPushLink("//evil.com/mashq")).toBe(false);
    expect(isPushLink("/\\evil.com")).toBe(false);
    expect(isPushLink("/")).toBe(true);
  });
  it("returns newer, recent notifications oldest first, at most five", () => {
    const at = 1_000_000_000_000;
    const rows = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, title: "t", body: "b", link: "", created_at: at }));
    rows.push({ id: 9, title: "old", body: "b", link: "", created_at: at - 8 * 86_400_000 });
    const got = freshPushes(rows, 2, at);
    expect(got.map((row) => row.id)).toEqual([4, 5, 6, 7, 8]);
  });
});
