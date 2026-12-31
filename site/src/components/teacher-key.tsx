"use client";

import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import { Dialog } from "@base-ui/react/dialog";
import { KeyRound, Lock, LockOpen } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { prefsStore, setShowKeys, usePrefs } from "@/components/prefs";
import { useAccount } from "@/lib/account";
import { createStore } from "@/lib/local-store";

/** Whether the PIN dialog is open. Not persisted. */
const pinStore = createStore<boolean>(() => false, () => undefined, false);
const openPin = () => pinStore.set(true);
const closePin = () => pinStore.set(false);

/** The key was refused (PIN set, cookie missing or old): close it and ask. */
export function lockKeys(): void {
  setShowKeys(false);
  openPin();
}

export async function toggleKeys(): Promise<void> {
  if (prefsStore.get().showKeys) {
    setShowKeys(false);
    return;
  }
  try {
    const response = await fetch("/api/teacher", { cache: "no-store" });
    const status = (await response.json()) as { required: boolean; unlocked: boolean };
    if (!status.unlocked) {
      openPin();
      return;
    }
  } catch {
    // Offline: try to open; the fetch for keys will report the problem.
  }
  setShowKeys(true);
}

export function KeyToggle({ compact = false }: { compact?: boolean }) {
  const en = useEn();
  const { showKeys } = usePrefs();
  const { me } = useAccount();
  // A signed-in student has no use for the answer-key lock.
  if (me?.student && !me.teacher) return null;
  return (
    <button
      type="button"
      onClick={() => void toggleKeys()}
      aria-pressed={showKeys}
      title={(en ? "Answer key (K)" : "Javob kaliti (K)")}
      className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-sm font-semibold transition-colors ${
        showKeys ? "border-gold bg-key-bg text-gold" : "border-line bg-surface text-ink hover:bg-hover"
      }`}
    >
      {showKeys ? <LockOpen className="size-4" aria-hidden /> : <Lock className="size-4" aria-hidden />}
      <span className={compact ? "sr-only" : "hidden md:inline"}>{showKeys ? <T uz={"Kalit ochiq"} en={"Key open"} /> : <T uz={"Kalit yopiq"} en={"Key closed"} />}</span>
    </button>
  );
}

export function PinDialog() {
  const en = useEn();
  const open = useSyncExternalStore(pinStore.subscribe, pinStore.get, pinStore.getServer);
  const [pin, setPin] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "wrong" | "locked" | "error">("idle");
  const [minutes, setMinutes] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setState("busy");
    try {
      const response = await fetch("/api/teacher", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      if (response.ok) {
        setPin("");
        setState("idle");
        closePin();
        setShowKeys(true);
        return;
      }
      if (response.status === 429) {
        const data = (await response.json().catch(() => ({}))) as { minutes?: number };
        setMinutes(data.minutes ?? 15);
        setState("locked");
      } else setState(response.status === 401 ? "wrong" : "error");
    } catch {
      setState("error");
    }
    input.current?.select();
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          closePin();
          setPin("");
          setState("idle");
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]" />
        <Dialog.Popup
          initialFocus={input}
          className="fixed top-1/2 left-1/2 z-50 w-[min(92vw,24rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-line bg-surface p-6 shadow-2xl"
        >
          <form onSubmit={submit}>
            <div className="flex items-center gap-2 text-heading">
              <KeyRound className="size-5" aria-hidden />
              <Dialog.Title className="font-serif text-xl"><T uz={"Javob kaliti o'qituvchi uchun"} en={"The answer key is for the teacher"} /></Dialog.Title>
            </div>
            <Dialog.Description className="mt-2 text-sm leading-relaxed text-ink-muted">
              <T uz={"Javoblar va yechimlar faqat o'qituvchiga ochiladi. Admin parolini (yoki o'qituvchi PIN-kodini) kiriting. O'quvchilar javoblarini kalitsiz ham tekshira oladi: har savol ostidagi «Tekshirish» tugmasi bor."} en={"Answers and solutions open only for the teacher. Enter the admin password (or the teacher PIN). Students can check their answers without the key: each question has a “Check” button."} />
            </Dialog.Description>
            <input
              ref={input}
              type="password"
              autoComplete="current-password"
              value={pin}
              onChange={(event) => {
                setPin(event.target.value);
                if (state !== "busy") setState("idle");
              }}
              className="field mt-4 text-lg tracking-widest"
              aria-label={(en ? "Admin password or PIN" : "Admin paroli yoki PIN")}
              aria-invalid={state === "wrong"}
            />
            <p role="status" className="mt-2 min-h-5 text-sm text-bad">
              {state === "wrong" && <T uz={"Parol yoki PIN noto'g'ri. Qayta urinib ko'ring."} en={"Wrong password or PIN. Try again."} />}
              {state === "locked" && <T uz={`Juda ko'p noto'g'ri urinish. ${minutes} daqiqadan keyin qayta urinib ko'ring.`} en={`Too many wrong tries. Try again in ${minutes} minutes.`} />}
              {state === "error" && <T uz={"Server bilan bog'lanib bo'lmadi."} en={"Could not reach the server."} />}
            </p>
            <div className="mt-3 flex justify-end gap-2">
              <Dialog.Close className="btn"><T uz={"Bekor qilish"} en={"Cancel"} /></Dialog.Close>
              <button type="submit" className="btn-primary" disabled={!pin || state === "busy"}>
                {state === "busy" ? <T uz={"Tekshirilmoqda…"} en={"Checking…"} /> : <T uz={"Ochish"} en={"Open"} />}
              </button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

type KeyState<T> = { data: T | null; state: "off" | "loading" | "ready" | "error" };
type Loaded = { ok: true; data: unknown } | { ok: false; locked: boolean };

/** One request per URL while the key stays open; several sections share it. */
const requests = new Map<string, Promise<Loaded>>();

function load(url: string): Promise<Loaded> {
  let request = requests.get(url);
  if (!request) {
    request = fetch(url, { cache: "no-store" })
      .then(async (response): Promise<Loaded> => {
        if (response.status === 401) return { ok: false, locked: true };
        if (!response.ok) return { ok: false, locked: false };
        return { ok: true, data: await response.json() };
      })
      .catch((): Loaded => ({ ok: false, locked: false }));
    requests.set(url, request);
    void request.then((result) => {
      if (!result.ok) requests.delete(url);
    });
  }
  return request;
}

/** Fetch teacher-only data while the key is open. */
export function useTeacherData<T>(url: string | null): KeyState<T> {
  const { showKeys } = usePrefs();
  const [result, setResult] = useState<{ url: string; data: T | null; failed: boolean } | null>(null);

  useEffect(() => {
    if (!showKeys) {
      requests.clear();
      return;
    }
    if (!url) return;
    let cancelled = false;
    void load(url).then((loaded) => {
      if (cancelled) return;
      if (loaded.ok) setResult({ url, data: loaded.data as T, failed: false });
      else if (loaded.locked) lockKeys();
      else setResult({ url, data: null, failed: true });
    });
    return () => {
      cancelled = true;
    };
  }, [showKeys, url]);

  if (!showKeys || !url) return { data: null, state: "off" };
  if (!result || result.url !== url) return { data: null, state: "loading" };
  return { data: result.data, state: result.failed ? "error" : "ready" };
}
