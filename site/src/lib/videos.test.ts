import { statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LESSON_VIDEOS, videoBytes } from "./videos";

const LIMIT = 25 * 1024 * 1024; // Cloudflare Workers static-asset size limit

describe("lesson videos", () => {
  const all = Object.values(LESSON_VIDEOS).flat();

  it("lists the real size of every file and keeps it under the asset limit", () => {
    expect(all.length).toBeGreaterThan(0);
    for (const video of all) {
      const name = video.src.split("/").pop() as string;
      const size = statSync(join(__dirname, "../../public/videos", name)).size;
      expect(video.bytes, `${name} size in videos.ts`).toBe(size);
      expect(size, `${name} must stay under 25 MiB`).toBeLessThan(LIMIT);
      expect(videoBytes(name)).toBe(size);
    }
  });

  it("has a poster file for every video", () => {
    for (const video of all) {
      const name = video.poster.split("/").pop() as string;
      expect(statSync(join(__dirname, "../../public/videos", name)).size).toBeGreaterThan(0);
    }
  });
});
