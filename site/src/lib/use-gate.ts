"use client";

import { useMemo, useSyncExternalStore } from "react";
import { currentLesson, isLocked, normalizeGate, type Gate } from "@/lib/gate";
import { createStore, readItem, writeItem } from "@/lib/local-store";
import { useProgress } from "@/lib/progress";

const KEY = "sat-gate-v1";

/** Kept in the browser so a locked lesson stays locked while the account loads or the student is offline. */
export const gateStore = createStore<Gate | null>(
  () => normalizeGate(JSON.parse(readItem(KEY) ?? "null")),
  (value) => writeItem(KEY, JSON.stringify(value)),
  null,
);

export function useGate() {
  const gate = useSyncExternalStore(gateStore.subscribe, gateStore.get, gateStore.getServer);
  const progress = useProgress();
  return useMemo(() => ({ gate, current: currentLesson(gate, progress), locked: (code: string) => isLocked(gate, progress, code) }), [gate, progress]);
}
