"use client";

import { useSignedIn } from "@/lib/account";
import { useEffect } from "react";

/*
 * Minutes on the site while it is open and visible, for a signed-in student: they go to /api/app/time,
 * the same place the Android app sent them, so the teacher's panel keeps showing study time.
 * The server keeps the larger count per day, so the whole day's total is sent.
 */
const KEY = "sat-studytime";

function tashkentDay(ms: number): string {
  return new Date(ms + 5 * 3_600_000).toISOString().slice(0, 10);
}

function read(): Record<string, number> {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, number>;
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

export function StudyTime() {
  const { ready, signedIn } = useSignedIn();
  useEffect(() => {
    if (!ready || !signedIn) return;
    let last = Date.now();
    let lastSync = 0;
    let goal = -1;
    const sync = async () => {
      lastSync = Date.now();
      try {
        if (goal < 0) {
          const current = await fetch("/api/app/time", { cache: "no-store", credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null));
          goal = current && typeof current.goal === "number" ? current.goal : 0;
        }
        const t = read();
        const days = Object.keys(t).sort().slice(-3).map((day) => ({ day, sec: Math.floor(t[day]) }));
        if (!days.length) return;
        await fetch("/api/app/time", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ days, goal }) });
      } catch {
        /* offline: the next sync sends the same totals */
      }
    };
    const tick = () => {
      const now = Date.now();
      const dt = Math.min(60, Math.round((now - last) / 1000));
      last = now;
      if (document.hidden || dt <= 0) return;
      const t = read();
      const day = tashkentDay(now);
      t[day] = (t[day] ?? 0) + dt;
      const cut = tashkentDay(now - 15 * 86_400_000);
      for (const key of Object.keys(t)) if (key < cut) delete t[key];
      try {
        localStorage.setItem(KEY, JSON.stringify(t));
      } catch {
        /* storage full or blocked */
      }
      if (now - lastSync > 120_000) void sync();
    };
    const onVisibility = () => {
      last = Date.now();
      if (document.hidden) void sync();
    };
    const id = setInterval(tick, 15_000);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [ready, signedIn]);
  return null;
}
