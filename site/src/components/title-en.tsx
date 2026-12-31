"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useTitle } from "@/components/lesson-titles";
import { useEn } from "@/components/prefs";

const TITLES: Record<string, string> = {
  "/": "SAT Math — Teacher's guide",
  "/darslar": "Lessons",
  "/mashq": "Practice",
  "/mashq/sat": "SAT-style questions",
  "/takrorlash": "Review",
  "/test": "Full practice test",
  "/mini": "Mini test",
  "/diagnostika": "Diagnostic test",
  "/daraja": "Level test",
  "/natijam": "My results",
  "/lugat": "Glossary",
  "/formulalar": "Formulas",
  "/varaq": "Worksheet",
  "/kirish": "Join your class",
  "/sertifikat": "Check a certificate",
  "/keldim": "Attendance",
  "/darsda": "In class",
};

/** Page titles come from the server in Uzbek; while EN is on, the browser tab shows English. */
export function TitleEn() {
  const path = usePathname();
  const en = useEn();
  const titleOf = useTitle();
  const code = path.startsWith("/dars/") ? decodeURIComponent(path.slice(6)) : "";
  const lesson = code ? titleOf(code, "") : "";
  useEffect(() => {
    const title = lesson ? `${code}. ${lesson}` : TITLES[path];
    if (!en || !title) return;
    let original = "";
    const apply = () => {
      if (document.title.startsWith(title)) return;
      original = document.title;
      const site = original.split(" · ").slice(1);
      document.title = [title, ...site].join(" · ");
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => {
      observer.disconnect();
      if (original) document.title = original;
    };
  }, [code, en, lesson, path]);
  return null;
}
