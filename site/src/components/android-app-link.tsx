"use client";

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
      href="/downloads/sat-math.apk?v=2.2.0"
      download="sat-math.apk"
      className="android-promo no-print flex items-center gap-2.5 rounded-lg border border-line bg-surface px-3 py-2.5 text-ink hover:bg-hover"
    >
      <Smartphone className="size-4 shrink-0 text-brand" aria-hidden />
      <span className="min-w-0 leading-snug">
        <span className="block text-sm font-semibold">Android ilova</span>
        <span className="block text-xs text-ink-muted">Yangi 2.2: darslar ketma-ket ochiladi, qulf va qolgan ishlar ko‘rinadi. APK, Play Store kerak emas</span>
      </span>
    </a>
  );
}
