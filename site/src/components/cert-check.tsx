"use client";
import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import { useCallback, useEffect, useState } from "react";

type Cert = { ok: boolean; error?: string; name?: string; lessons?: number; date?: string };

/** English for the messages of /api/cert. */
const CERT_ERROR_EN: Record<string, string> = { "Kod 10 belgidan iborat.": "The code has 10 characters.", "Bunday sertifikat topilmadi.": "No certificate with this code was found." };

export function CertCheck() {
  const en = useEn();
  const [code, setCode] = useState("");
  const [result, setResult] = useState<Cert | null>(null);
  const [busy, setBusy] = useState(false);

  const check = useCallback(async (value: string) => {
    const clean = value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (clean.length !== 10) return setResult({ ok: false, error: (en ? "The code has 10 characters." : "Kod 10 belgidan iborat.") });
    setBusy(true);
    const response = await fetch(`/api/cert?c=${clean}`, { cache: "no-store" }).catch(() => null);
    setBusy(false);
    if (!response) return setResult({ ok: false, error: (en ? "Check your internet connection." : "Internet aloqasini tekshiring.") });
    setResult((await response.json().catch(() => ({ ok: false }))) as Cert);
  }, []);

  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("c");
    if (c) {
      setCode(c);
      void check(c);
    }
  }, [check]);

  return (
    <div className="card mt-5 space-y-3 p-5">
      <form className="flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); void check(code); }}>
        <input value={code} onChange={(event) => setCode(event.target.value)} maxLength={10} placeholder="ABCDE23456" className="field h-11 flex-1 uppercase tracking-widest" autoComplete="off" />
        <button type="submit" className="btn-primary h-11" disabled={busy}><T uz={"Tekshirish"} en={"Check"} /></button>
      </form>
      {result && !result.ok && <p className="font-semibold text-bad">{result.error ? <T uz={result.error} en={CERT_ERROR_EN[result.error] ?? result.error} /> : <T uz={"Topilmadi."} en={"Not found."} />}</p>}
      {result?.ok && (
        <dl className="space-y-2">
          <p className="font-semibold text-good"><T uz={"✓ Sertifikat haqiqiy"} en={"✓ The certificate is genuine"} /></p>
          <div><dt className="text-sm text-ink-muted"><T uz={"O'quvchi"} en={"Student"} /></dt><dd className="text-lg font-semibold text-heading">{result.name}</dd></div>
          <div><dt className="text-sm text-ink-muted"><T uz={"Kurs"} en={"Course"} /></dt><dd className="text-lg font-semibold text-heading"><T uz={"SAT Math — barcha"} en={"SAT Math — all"} />{" "}{result.lessons}{" "}<T uz={"ta dars"} en={"lessons"} /></dd></div>
          <div><dt className="text-sm text-ink-muted"><T uz={"Berilgan sana"} en={"Date issued"} /></dt><dd className="text-lg font-semibold text-heading">{result.date?.split("-").reverse().join(".")}</dd></div>
        </dl>
      )}
    </div>
  );
}
