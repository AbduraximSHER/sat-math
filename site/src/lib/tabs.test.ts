import { describe, expect, it } from "vitest";
import { badgeText, cleanPlaces, nextBar, tabOf, tapTab } from "@/lib/tabs";

describe("tabOf", () => {
  it("puts every page under one tab", () => {
    expect(tabOf("/")).toBe("home");
    expect(tabOf("/darslar")).toBe("lessons");
    expect(tabOf("/dars/2.6")).toBe("lessons");
    expect(tabOf("/mashq/sat")).toBe("practice");
    expect(tabOf("/takrorlash")).toBe("review");
    expect(tabOf("/test/3")).toBe("more");
    expect(tabOf("/admin")).toBeNull();
    expect(tabOf("/testlar")).toBeNull();
  });
});

describe("tapTab", () => {
  const places = { lessons: { url: "/dars/2.6", y: 900 } };
  it("returns to the remembered place of another tab", () => {
    expect(tapTab("lessons", "/mashq", 300, places)).toEqual({ kind: "go", url: "/dars/2.6", y: 900 });
    expect(tapTab("practice", "/", 0, places)).toEqual({ kind: "go", url: "/mashq", y: 0 });
  });
  it("scrolls the open tab to the top, then goes to its first page", () => {
    expect(tapTab("lessons", "/dars/2.6", 900, places)).toEqual({ kind: "top" });
    expect(tapTab("lessons", "/dars/2.6", 0, places)).toEqual({ kind: "go", url: "/darslar", y: 0 });
    expect(tapTab("lessons", "/darslar", 0, places)).toEqual({ kind: "none" });
  });
});

describe("nextBar", () => {
  const run = (ys: number[], max = 5000) => ys.reduce((bar, y) => nextBar(bar, y, max), { compact: false, anchor: 0 });
  it("shrinks on the way down and grows on the way up", () => {
    expect(run([100, 200]).compact).toBe(true);
    expect(run([100, 200, 190]).compact).toBe(true);
    expect(run([100, 200, 400, 370]).compact).toBe(false);
  });
  it("is full size at the top and at the end of the page", () => {
    expect(run([500, 1000, 20]).compact).toBe(false);
    expect(run([500, 4990]).compact).toBe(false);
  });
});

describe("stored places", () => {
  it("drops entries that do not belong to their tab", () => {
    expect(cleanPlaces({ lessons: { url: "/dars/2.6?x=1", y: 10 }, practice: { url: "https://evil.example", y: 0 }, review: { url: "/mashq", y: 1 }, home: null })).toEqual({
      lessons: { url: "/dars/2.6?x=1", y: 10 },
    });
    expect(cleanPlaces("x")).toEqual({});
  });
  it("caps the badge", () => {
    expect(badgeText(7)).toBe("7");
    expect(badgeText(140)).toBe("99+");
  });
});
