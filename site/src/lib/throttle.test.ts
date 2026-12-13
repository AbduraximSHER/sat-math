import { describe, expect, it } from "vitest";
import { LOCK_MS, MAX_TRIES, nextThrottle } from "./throttle-rule";

describe("nextThrottle", () => {
  it("counts failures and locks after the last allowed try", () => {
    let row = null as ReturnType<typeof nextThrottle> | null;
    for (let i = 1; i < MAX_TRIES; i += 1) {
      row = nextThrottle(row, 1000);
      expect(row).toEqual({ failed: i, locked_until: 0 });
    }
    expect(nextThrottle(row, 1000)).toEqual({ failed: 0, locked_until: 1000 + LOCK_MS });
  });

  it("starts a fresh count once a lock has run out", () => {
    const locked = { failed: 0, locked_until: 5000 };
    expect(nextThrottle(locked, 6000)).toEqual({ failed: 1, locked_until: 0 });
  });
});
