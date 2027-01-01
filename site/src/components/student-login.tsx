"use client";

import { useEn } from "@/components/prefs";
import { T } from "@/components/t";
import { CloudCheck, Eye, EyeOff, LogOut, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AssignmentsPanel, MessagesPanel } from "@/components/account";
import { ContinueButton, PlacementButton } from "@/components/home-progress";
import { isNewcomer } from "@/lib/plan";
import { useProgress } from "@/lib/progress";
import { signIn, signOut, syncNow, useAccount, useHold } from "@/lib/account";

const ERRORS: Record<string, string> = {
  "no-class": "Bunday sinf kodi topilmadi. Kodni o'qituvchingizdan qayta so'rang.",
  "wrong-pin": "PIN noto'g'ri. Qayta urinib ko'ring.",
  "bad-input": "Sinf kodi 6 belgi, ism kamida 2 harf, PIN 4–8 raqam bo'lishi kerak.",
  "no-database": "Sinf tizimi hali ulanmagan.",
  network: "Internet aloqasini tekshiring.",
};

const ERRORS_EN: Record<string, string> = {
  "no-class": "No class has this code. Ask your teacher for it again.",
  "wrong-pin": "Wrong PIN. Try again.",
  "bad-input": "The class code has 6 characters, the name at least 2 letters and the PIN 4–8 digits.",
  "no-database": "The class system is not connected yet.",
  network: "Check your internet connection.",
};

/** What to do right after signing in: one clear button, never one that leads to a closed page. */
function FirstStep({ titles, order, next }: { titles: Record<string, string>; order: string[]; next: string }) {
  const progress = useProgress();
  const closed = useHold().on;
  const fresh = isNewcomer(progress);
  return (
    <section className="card border-line-brand bg-say-bg p-5" aria-labelledby="birinchi-qadam">
      <h2 id="birinchi-qadam" className="font-serif text-xl text-heading">
        {fresh ? <T uz="Shu yerdan boshlang" en="Start here" /> : <T uz="Davom eting" en="Carry on" />}
      </h2>
      <p className="mt-1 text-sm text-ink">
        {!fresh ? (
          <T uz="To'xtagan joyingizdan davom eting." en="Pick up where you stopped." />
        ) : closed ? (
          <T uz="Darsni o'qing, misollarni ko'ring va oxiridagi savollarni yeching. Testlarni o'qituvchingiz ochadi." en="Read the lesson, follow the examples and solve the questions at the end. Your teacher opens the tests." />
        ) : (
          <T uz="Qisqa test darajangizni va qaysi darsdan boshlashni ko'rsatadi. Taxminan 20–30 daqiqa, natija o'qituvchiga boradi." en="A short test shows your level and which lesson to start with. About 20–30 minutes; your teacher gets the result." />
        )}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {next ? (
          <Link href={next} className="btn-primary h-11 px-5 text-base"><T uz="Ochmoqchi bo'lgan sahifaga o'tish" en="Go to the page you wanted" /></Link>
        ) : fresh && !closed ? (
          <PlacementButton />
        ) : (
          <ContinueButton titles={titles} order={order} />
        )}
        <Link href="/darslar" className="btn h-11 px-4 text-base"><T uz="Hamma darslar" en="All lessons" /></Link>
      </div>
    </section>
  );
}

export function StudentLogin({ titles, order }: { titles: Record<string, string>; order: string[] }) {
  const en = useEn();
  const { loaded, me, syncing, syncError } = useAccount();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<React.ReactNode>("");
  const [welcome, setWelcome] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [next, setNext] = useState("");

  if (!loaded) return <p className="mt-8 text-ink-muted"><T uz={"Yuklanmoqda…"} en={"Loading…"} /></p>;
  if (me && !me.database) {
    return (
      <p className="card mt-6 p-6 text-ink-muted">
        <T uz={"Sinf tizimi hali ulanmagan. Hozircha natijalar shu qurilmada saqlanadi:"} en={"The class system is not connected yet. For now results are saved on this device:"} />{" "}<Link href="/natijam" className="text-brand underline"><T uz={"Natijalarim"} en={"My results"} /></Link>.
      </p>
    );
  }

  if (me?.student) {
    return (
      <div className="mt-6 space-y-4">
        {welcome && <p className="rounded-lg border border-good/40 bg-good-bg px-4 py-3 text-sm text-good">{welcome}</p>}
        <FirstStep titles={titles} order={order} next={next} />
        <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="font-serif text-2xl text-heading">{me.student.name}</p>
            <p className="text-sm text-ink-muted">
              {me.student.className}{" "}<T uz={"· sinf kodi"} en={"· class code"} />{" "}<span className="font-mono font-semibold text-ink">{me.student.classCode}</span>
            </p>
            <p className={`mt-2 flex items-center gap-1.5 text-sm ${syncError ? "text-bad" : "text-good"}`}>
              <CloudCheck className="size-4" aria-hidden />
              {syncing ? <T uz={"Saqlanmoqda…"} en={"Saving…"} /> : syncError ? <T uz={"Saqlab bo'lmadi, internet qaytganda yana urinadi."} en={"Could not save; it will retry when you are online."} /> : <T uz={"Natijalar akkauntda saqlanadi va o'qituvchiga ko'rinadi."} en={"Results are saved to your account and your teacher can see them."} />}
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn" onClick={() => void syncNow()} disabled={syncing}>
              <RefreshCw className="size-4" aria-hidden />{" "}<T uz={"Saqlash"} en={"Save"} />
            </button>
            <button
              type="button"
              className="btn"
              onClick={async () => {
                setBusy(true);
                await signOut();
                setBusy(false);
                setWelcome("");
                setNext("");
                setPin("");
              }}
              disabled={busy}
            >
              <LogOut className="size-4" aria-hidden />{" "}<T uz={"Chiqish"} en={"Sign out"} />
            </button>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-ink-muted">
          <T uz={"Chiqqaningizda natijalar shu qurilmadan o'chiriladi, lekin akkauntda qoladi: istalgan qurilmada sinf kodi, ism va PIN bilan kirsangiz, hammasi qaytadi."} en={"When you sign out, results are removed from this device but stay in your account: sign in on any device with the class code, name and PIN and everything returns."} />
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
      // A new account stays here first, so the student sees the name and PIN they just chose.
      const wanted = new URLSearchParams(window.location.search).get("next") ?? "";
      const target = /^\/[a-z]/.test(wanted) && !wanted.startsWith("//") ? wanted : "";
      if (target && !result.created) {
        window.location.assign(target);
        return;
      }
      setNext(target);
      setWelcome(result.created ? (en ? `You joined the class! Your name: ${name.trim()}, PIN: ${pin}. Write them down: you sign in with them next time.` : `Sinfga qo'shildingiz! Ismingiz: ${name.trim()}, PIN: ${pin}. Yozib qo'ying: keyingi safar shu ikkisi bilan kirasiz.`) : (en ? "Welcome back! Your results were loaded onto this device." : "Xush kelibsiz! Natijalaringiz qurilmaga yuklandi."));
    }
    else if (result.error === "locked")
      setError(<T uz={`Juda ko'p noto'g'ri urinish. ${result.minutes ?? 10} daqiqadan keyin qayta urining.`} en={`Too many wrong tries. Try again in ${result.minutes ?? 10} minutes.`} />);
    else setError(<T uz={ERRORS[result.error] ?? ERRORS.network} en={ERRORS_EN[result.error] ?? ERRORS_EN.network} />);
  }

  return (
    <form onSubmit={submit} className="card mt-6 max-w-md space-y-4 p-5">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-semibold text-heading"><T uz="Sinf kodi" en="Class code" /></span>
        <input
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
          placeholder={(en ? "for example K7M2QP" : "masalan K7M2QP")}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          className="field h-11 font-mono text-lg tracking-widest"
          required
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-semibold text-heading"><T uz="Ism va familiya" en="Full name" /></span>
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} autoComplete="name" className="field h-11" required />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-semibold text-heading"><T uz="PIN (4–8 raqam)" en="PIN (4–8 digits)" /></span>
        <span className="relative">
        <input
          value={pin}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 8))}
          type={showPin ? "text" : "password"}
          inputMode="numeric"
          autoComplete="current-password"
          className="field h-11 w-full pr-12 tracking-widest"
          required
        />
        <button type="button" className="absolute inset-y-0 right-0 grid w-11 place-items-center text-ink-muted hover:text-ink" aria-pressed={showPin} aria-label={en ? "Show PIN" : "PIN'ni ko'rsatish"} onClick={() => setShowPin(!showPin)}>
          {showPin ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
        </button>
        </span>
      </label>
      {error && (
        <p role="alert" className="text-sm text-bad">
          {error}
        </p>
      )}
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        <T uz={busy ? "Kirilmoqda…" : "Kirish"} en={busy ? "Signing in…" : "Sign in"} />
      </button>
      <p className="text-xs leading-relaxed text-ink-muted">
        <T
          uz="Birinchi marta kirsangiz, shu ism va PIN bilan sinfga qo'shilasiz. Keyingi safar xuddi shunday yozing. PIN'ni unutsangiz, o'qituvchingiz uni tiklaydi. Shu qurilmadagi natijalaringiz akkauntga qo'shiladi."
          en="The first time, this name and PIN add you to the class. Type them the same way next time. If you forget the PIN, your teacher can reset it. Results on this device are added to your account."
        />
      </p>
    </form>
  );
}
