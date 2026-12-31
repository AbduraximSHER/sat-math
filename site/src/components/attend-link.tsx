"use client";

import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import { parseAttendanceQr } from "@/lib/attend-qr";
import Link from "next/link";
import { useEffect, useState } from "react";

/** A phone camera that scans the teacher's QR code opens /keldim#<lesson>.<code>: mark the attendance right here. */
export function AttendLink() {
  const en = useEn();
  const [state, setState] = useState<{ text: string; good: boolean; signIn?: boolean } | null>(null);
  useEffect(() => {
    const hit = parseAttendanceQr(window.location.hash || "");
    if (!hit || !hit.lesson) {
      setState({ text: en ? "No code found. Scan the QR code again, or type the code on the «In class» page." : "Kod topilmadi. QR kodni qayta skanerlang yoki «Darsda» sahifasida kodni yozing.", good: false });
      return;
    }
    void fetch("/api/attend", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: hit.code, lesson: hit.lesson, how: "qr" }) })
      .then(async (response) => ({ status: response.status, json: (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string; title?: string; already?: boolean } }))
      .then(({ status, json }) => {
        if (json.ok) {
          const title = json.title ?? "Dars";
          setState({ text: json.already ? (en ? `✓ You are already marked for «${title}».` : `✓ Siz «${title}» darsida allaqachon belgilangansiz.`) : (en ? `✓ Marked: «${title}».` : `✓ Belgilandi: «${title}».`), good: true });
        } else if (status === 401) {
          setState({ text: en ? "Join your class first, then type this code on the «In class» page." : "Avval sinfga kiring, so'ng «Darsda» sahifasida shu kodni yozing.", good: false, signIn: true });
        } else setState({ text: json.error ?? (en ? "Could not mark it." : "Belgilab bo'lmadi."), good: false });
      })
      .catch(() => setState({ text: en ? "Check your internet connection and scan again." : "Internet aloqasini tekshiring va qayta skanerlang.", good: false }));
  }, [en]);
  return (
    <div className="space-y-3">
      <p className={`font-semibold ${state ? (state.good ? "text-good" : "text-bad") : "text-ink-muted"}`}>{state ? state.text : <T uz={"Belgilanmoqda…"} en={"Marking…"} />}</p>
      <Link href={state?.signIn ? "/kirish?next=%2Fdarsda" : "/darsda"} className="btn-primary h-10">{state?.signIn ? <T uz={"Sinfga kirish"} en={"Join your class"} /> : <T uz={"«Darsda» sahifasi"} en={"«In class» page"} />}</Link>
    </div>
  );
}
