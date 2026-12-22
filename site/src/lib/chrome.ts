"use client";

import { useEffect, useSyncExternalStore } from "react";

/** What the page frame (header, tab bar, drawer) is doing right now. Lives in memory only. */
type Chrome = { compact: boolean; title: string | null; drawer: boolean; holds: number };

const INITIAL: Chrome = { compact: false, title: null, drawer: false, holds: 0 };
let state = INITIAL;
const listeners = new Set<() => void>();

export const getChrome = () => state;

export function setChrome(patch: Partial<Chrome>): void {
  const next = { ...state, ...patch };
  if ((Object.keys(next) as (keyof Chrome)[]).every((key) => next[key] === state[key])) return;
  state = next;
  listeners.forEach((listener) => listener());
}

export function useChrome<T>(select: (chrome: Chrome) => T): T {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => select(state),
    () => select(INITIAL),
  );
}

/** Hide the tab bar while something needs full attention, such as a running test. */
export function useFocusTime(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    setChrome({ holds: state.holds + 1 });
    return () => setChrome({ holds: state.holds - 1 });
  }, [active]);
}
