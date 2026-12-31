"use client";

import { useSyncExternalStore } from "react";
import type { AssignmentStatus, Assignment } from "@/lib/classroom";
import { mergeAttempts } from "@/lib/classroom";
import type { Gate } from "@/lib/gate";
import { gateStore } from "@/lib/use-gate";
import { historyStore, writeSession, type ExamAttempt } from "@/lib/exam-history";
import { mergeProgress, normalizeProgress, progressStore, type Progress } from "@/lib/progress";
import { formOpen, normalizeTestLock, type TestLock } from "@/lib/test-lock";

export type Announcement = { id: number; class_id: number | null; text: string; created_at: number };
export type Message = { id: number; text: string; created_at: number; read_at: number | null };
export type StudentInfo = { name: string; className: string; classCode: string; gate?: Gate | null };
export type AssignmentView = Assignment & { status: AssignmentStatus };
export type Me = {
  database: boolean;
  student: StudentInfo | null;
  state?: { progress: Progress; exams: ExamAttempt[] };
  assignments?: AssignmentView[];
  announcements: Announcement[];
  /** Private messages from the teacher, unread first. Only for signed-in students. */
  messages?: Message[];
  /** Which full practice tests this visitor may take (lib/test-lock.ts). */
  testLock?: TestLock;
  /** True for the teacher's own browser (admin session). */
  teacher?: boolean;
};
export type Account = { loaded: boolean; me: Me | null; syncing: boolean; syncError: boolean };

let account: Account = { loaded: false, me: null, syncing: false, syncError: false };
const listeners = new Set<() => void>();
const SERVER: Account = account;

function setAccount(next: Partial<Account>) {
  account = { ...account, ...next };
  // A failed request (me: null) says nothing about the class, so the last known gate stays.
  if (next.me && JSON.stringify(gateStore.get()) !== JSON.stringify(next.me.student?.gate ?? null)) gateStore.set(next.me.student?.gate ?? null);
  listeners.forEach((listener) => listener());
}

export function useAccount(): Account {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => account,
    () => SERVER,
  );
}

/** Bring the account's saved work into this browser, keeping the better result per item. */
function pullState(me: Me) {
  if (!me.state) return;
  progressStore.set((local) => mergeProgress(local, me.state!.progress));
  const fromServer = me.state.exams.map((row) => ({ ...row, results: row.results ?? {} }));
  historyStore.set((local) => mergeAttempts(local, fromServer));
}

const slim = (rows: ExamAttempt[]) => rows.map((row) => ({ ...row, results: {}, times: undefined }));

let timer: number | undefined;
let watching = false;

async function pushNow() {
  if (!account.me?.student) return;
  setAccount({ syncing: true });
  try {
    const response = await fetch("/api/me", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "sync", progress: progressStore.get(), exams: slim(historyStore.get()) }),
    });
    if (response.status === 401) {
      setAccount({ me: { ...account.me, student: null }, syncing: false });
      return;
    }
    if (!response.ok) throw new Error(String(response.status));
    const me = (await response.json()) as Me;
    setAccount({ me, syncing: false, syncError: false });
  } catch {
    setAccount({ syncing: false, syncError: true });
  }
}

function schedulePush(delay = 2500) {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void pushNow(), delay);
}

function watch() {
  if (watching) return;
  watching = true;
  progressStore.subscribe(() => account.me?.student && schedulePush());
  historyStore.subscribe(() => account.me?.student && schedulePush(500));
  window.addEventListener("pagehide", () => {
    if (!account.me?.student || timer === undefined) return;
    window.clearTimeout(timer);
    const body = JSON.stringify({ action: "sync", progress: progressStore.get(), exams: slim(historyStore.get()) });
    void fetch("/api/me", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: body.length < 60_000 });
  });
}

let loading: Promise<void> | null = null;

/** Load the account once per page view; signed-in students get their work merged and kept in sync. */
export function loadAccount(): Promise<void> {
  loading ??= (async () => {
    try {
      const response = await fetch("/api/me", { cache: "no-store" });
      const me = (await response.json()) as Me;
      setAccount({ loaded: true, me });
      if (me.student) {
        pullState(me);
        watch();
        schedulePush(800);
      }
    } catch {
      setAccount({ loaded: true, me: null });
    }
  })();
  return loading;
}

export async function signIn(code: string, name: string, pin: string): Promise<{ ok: true; created: boolean } | { ok: false; error: string; minutes?: number }> {
  const response = await fetch("/api/me", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "login", code, name, pin }),
  });
  const data = (await response.json().catch(() => ({ error: "network" }))) as Me & { created?: boolean; error?: string; minutes?: number };
  if (!response.ok) return { ok: false, error: data.error ?? "network", minutes: data.minutes };
  setAccount({ loaded: true, me: data });
  pullState(data);
  watch();
  await pushNow();
  return { ok: true, created: Boolean(data.created) };
}

export async function signOut(): Promise<void> {
  window.clearTimeout(timer);
  await pushNow();
  await fetch("/api/me", { method: "DELETE" });
  // The work is saved in the account; clear this browser so the next person starts clean.
  progressStore.set(normalizeProgress({}));
  historyStore.set([]);
  writeSession(null);
  setAccount({ me: account.me ? { ...account.me, student: null, assignments: [], state: undefined } : null });
}

/** Mark a teacher's message as read, on the server and on this page. */
export async function markRead(id: number): Promise<void> {
  if (!account.me) return;
  const at = Date.now();
  setAccount({ me: { ...account.me, messages: account.me.messages?.map((row) => (row.id === id ? { ...row, read_at: at } : row)) } });
  await fetch("/api/me", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "read", id }) }).catch(() => undefined);
}

export function syncNow(): Promise<void> {
  return pushNow();
}

/**
 * Whether a full practice test variant is open to this visitor. Until the account has loaded
 * the answer is unknown (ready: false); the server checks again when the test is graded.
 */
export function useTestLock(): { ready: boolean; signedIn: boolean; hold: boolean; locked: (form: number) => boolean } {
  const { loaded, me } = useAccount();
  const lock = normalizeTestLock(me?.testLock);
  return {
    ready: loaded,
    signedIn: Boolean(me?.student),
    hold: Boolean(lock?.hold),
    locked: (form: number) => Boolean(lock && !formOpen(lock, form)),
  };
}

/** Whether the teacher keeps every test and assignment closed for this visitor (never for the teacher). */
export function useHold(): { ready: boolean; on: boolean } {
  const { loaded, me } = useAccount();
  return { ready: loaded, on: Boolean(normalizeTestLock(me?.testLock)?.hold) };
}

/** A signed-in student or the teacher. Visitors who are not signed in see no lessons or tests. */
export function useSignedIn(): { ready: boolean; signedIn: boolean } {
  const { loaded, me } = useAccount();
  return { ready: loaded, signedIn: Boolean(me?.student || me?.teacher || (me && me.database === false)) };
}
