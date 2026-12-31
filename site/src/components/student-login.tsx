"use client";

import { CloudCheck, LogOut, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AssignmentsPanel, MessagesPanel } from "@/components/account";
import { signIn, signOut, syncNow, useAccount } from "@/lib/account";

const ERRORS: Record<string, string> = {
  "no-class": "Bunday sinf kodi topilmadi. Kodni o'qituvchingizdan qayta so'rang.",
  "wrong-pin": "PIN noto'g'ri. Qayta urinib ko'ring.",
  "bad-input": "Sinf kodi 6 belgi, ism kamida 2 harf, PIN 4–8 raqam bo'lishi kerak.",
  "no-database": "Sinf tizimi hali ulanmagan.",
  network: "Internet aloqasini tekshiring.",
};

export function StudentLogin() {
  const { loaded, me, syncing, syncError } = useAccount();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [welcome, setWelcome] = useState("");

  if (!loaded) return <p className="mt-8 text-ink-muted">Yuklanmoqda…</p>;
  if (me && !me.database) {
    return (
      <p className="card mt-6 p-6 text-ink-muted">
        Sinf tizimi hali ulanmagan. Hozircha natijalar shu qurilmada saqlanadi: <Link href="/natijam" className="text-brand underline">Natijalarim</Link>.
      </p>
    );
  }

  if (me?.student) {
    return (
      <div className="mt-6 space-y-4">
        {welcome && <p className="rounded-lg border border-good/40 bg-good-bg px-4 py-3 text-sm text-good">{welcome}</p>}
        <div className="card flex flex-wrap items-center gap-4 p-5">
          <div className="min-w-0 flex-1">
            <p className="font-serif text-2xl text-heading">{me.student.name}</p>
            <p className="text-sm text-ink-muted">
              {me.student.className} · sinf kodi <span className="font-mono font-semibold text-ink">{me.student.classCode}</span>
            </p>
            <p className={`mt-2 flex items-center gap-1.5 text-sm ${syncError ? "text-bad" : "text-good"}`}>
              <CloudCheck className="size-4" aria-hidden />
              {syncing ? "Saqlanmoqda…" : syncError ? "Saqlab bo'lmadi, internet qaytganda yana urinadi." : "Natijalar akkauntda saqlanadi va o'qituvchiga ko'rinadi."}
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn" onClick={() => void syncNow()} disabled={syncing}>
              <RefreshCw className="size-4" aria-hidden /> Saqlash
            </button>
            <button
              type="button"
              className="btn"
              onClick={async () => {
                setBusy(true);
                await signOut();
                setBusy(false);
                setWelcome("");
              }}
              disabled={busy}
            >
              <LogOut className="size-4" aria-hidden /> Chiqish
            </button>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-ink-muted">
          Chiqqaningizda natijalar shu qurilmadan o&apos;chiriladi, lekin akkauntda qoladi: istalgan qurilmada sinf kodi, ism va PIN bilan
          kirsangiz, hammasi qaytadi.
        </p>
        <MessagesPanel />
        <AssignmentsPanel />
      </div>
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const result = await signIn(code.trim().toUpperCase(), name, pin);
    setBusy(false);
    if (result.ok) {
      // Sent here from a lesson or test page (middleware.ts): go back to it.
      const next = new URLSearchParams(window.location.search).get("next") ?? "";
      if (/^\/[a-z]/.test(next) && !next.startsWith("//")) {
        window.location.assign(next);
        return;
      }
      setWelcome(result.created ? "Sinfga qo'shildingiz! PIN'ni eslab qoling." : "Xush kelibsiz! Natijalaringiz qurilmaga yuklandi.");
    }
    else if (result.error === "locked") setError(`Juda ko'p noto'g'ri urinish. ${result.minutes ?? 10} daqiqadan keyin qayta urining.`);
    else setError(ERRORS[result.error] ?? ERRORS.network);
  }

  return (
    <form onSubmit={submit} className="card mt-6 max-w-md space-y-4 p-5">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-semibold text-heading">Sinf kodi</span>
        <input
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
          placeholder="masalan K7M2QP"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          className="field h-11 font-mono text-lg tracking-widest"
          required
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-semibold text-heading">Ism va familiya</span>
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} autoComplete="name" className="field h-11" required />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-semibold text-heading">PIN (4–8 raqam)</span>
        <input
          value={pin}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 8))}
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          className="field h-11 tracking-widest"
          required
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-bad">
          {error}
        </p>
      )}
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {busy ? "Kirilmoqda…" : "Kirish"}
      </button>
      <p className="text-xs leading-relaxed text-ink-muted">
        Birinchi marta kirsangiz, shu ism va PIN bilan sinfga qo&apos;shilasiz. Keyingi safar xuddi shunday yozing. PIN&apos;ni unutsangiz,
        o&apos;qituvchingiz uni tiklaydi. Shu qurilmadagi natijalaringiz akkauntga qo&apos;shiladi.
      </p>
    </form>
  );
}
