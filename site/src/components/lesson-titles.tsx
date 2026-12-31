"use client";

import { createContext, useCallback, useContext } from "react";
import { useEn } from "@/components/prefs";

/** English lesson titles by code, and unit titles by "u" + code; the shell provides them. */
export const EnglishTitles = createContext<Record<string, string>>({});

/** The title in the interface language: the Uzbek one passed in, or the English one while EN is on. */
export function useTitle(): (key: string, uz: string) => string {
  const en = useEn();
  const titles = useContext(EnglishTitles);
  return useCallback((key: string, uz: string) => (en ? (titles[key] ?? uz) : uz), [en, titles]);
}
