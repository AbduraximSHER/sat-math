"use client";

import { T } from "@/components/t";
import { Smartphone } from "lucide-react";
import { useEffect, useState } from "react";

/** Inside the Android app (its user agent carries "AbEnglishApp/") or an installed PWA there is nothing to download. */
function inApp() {
  try {
    if (/AbEnglishApp\//.test(navigator.userAgent)) return true;
    if (window.matchMedia?.("(display-mode: standalone)").matches) return true;
  } catch {
    // ignore
  }
  return false;
}

export function AndroidAppLink() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    // The server cannot know the browser, so the link appears after the first paint.
    setShow(!inApp());
  }, []);
  if (!show) return null;
  return (
    <a
      href="/downloads/sat-math.apk?v=2.3.0"
      download="sat-math.apk"
      className="android-promo no-print flex items-center gap-2.5 rounded-lg border border-line bg-surface px-3 py-2.5 text-ink hover:bg-hover"
    >
      <Smartphone className="size-4 shrink-0 text-brand" aria-hidden />
      <span className="min-w-0 leading-snug">
        <span className="block text-sm font-semibold"><T uz={"Android ilova"} en={"Android app"} /></span>
        <span className="block text-xs text-ink-muted"><T uz={"Darslar, topshiriqlar va jonli viktorina telefoningizda. Ilova o'zi yangilanadi. APK, Play Store kerak emas"} en={"Lessons, assignments and live quizzes on your phone. The app updates itself. APK, no Play Store needed"} /></span>
      </span>
    </a>
  );
}
