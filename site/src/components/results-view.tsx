"use client";

import { useTitle } from "@/components/lesson-titles";
import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import { ArrowRight, Check, ClipboardCopy, Download, Eye, Target, Upload, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  exportProgress,
  importProgress,
  mergeProgress,
  mistakesOf,
  progressStore,
  replaceProgress,
  solvedCount,
  useProgress,
} from "@/lib/progress";

type IndexUnit = { code: string; titleUz: string; lessons: { code: string; titleUz: string; bank: number }[] };

function Stat({ value, label, tone = "text-heading" }: { value: number | string; label: string; tone?: string }) {
  return (
    <div className="card px-4 py-3">
      <p className={`font-serif text-3xl tabular-nums ${tone}`}>{value}</p>
      <p className="text-sm leading-snug text-ink-muted">{label}</p>
    </div>
  );
}

function Transfer() {
  const en = useEn();
  const progress = useProgress();
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const backup = useMemo(() => exportProgress(progress), [progress]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(backup);
      setMessage({ ok: true, text: (en ? "Code copied. Paste it here on the other device." : "Kod nusxalandi. Uni boshqa qurilmada shu yerga qo'ying.") });
    } catch {
      setMessage({ ok: false, text: (en ? "Could not copy. Select the code and copy it by hand." : "Nusxalab bo'lmadi. Kodni qo'lda belgilab nusxalang.") });
    }
  }

  function load() {
    const incoming = importProgress(code);
    if (!incoming) {
      setMessage({ ok: false, text: (en ? "Wrong code. Check that it was copied in full." : "Kod noto'g'ri. To'liq nusxalanganini tekshiring.") });
      return;
    }
    replaceProgress(mergeProgress(progressStore.get(), incoming));
    setCode("");
    setMessage({ ok: true, text: (en ? "Results added. The best result for each question was kept." : "Natijalar qo'shildi. Har savol uchun eng yaxshi natija saqlandi.") });
  }

  return (
    <section className="mt-10" aria-labelledby="transfer">
      <h2 id="transfer" className="font-serif text-2xl text-heading">
        <T uz={"Ko'chirish"} en={"Transfer"} />
      </h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="card p-4">
          <p className="flex items-center gap-2 font-semibold text-heading">
            <Download className="size-4" aria-hidden />{" "}<T uz={"Shu qurilmadan olish"} en={"Take from this device"} />
          </p>
          <textarea readOnly value={backup} rows={3} aria-label={(en ? "Result code" : "Natija kodi")} className="field mt-3 h-auto font-mono text-xs" onFocus={(event) => event.target.select()} />
          <button type="button" className="btn mt-2 h-9 text-sm" onClick={copy}>
            <ClipboardCopy className="size-4" aria-hidden />{" "}<T uz={"Kodni nusxalash"} en={"Copy code"} />
          </button>
        </div>
        <div className="card p-4">
          <p className="flex items-center gap-2 font-semibold text-heading">
            <Upload className="size-4" aria-hidden />{" "}<T uz={"Boshqa qurilmadan qo'shish"} en={"Add from another device"} />
          </p>
          <textarea
            value={code}
            onChange={(event) => setCode(event.target.value)}
            rows={3}
            placeholder={(en ? "Paste the code here" : "Kodni shu yerga qo'ying")}
            aria-label={(en ? "Code to add" : "Qo'shiladigan kod")}
            className="field mt-3 h-auto font-mono text-xs"
          />
          <button type="button" className="btn-primary mt-2 h-9 text-sm" onClick={load} disabled={!code.trim()}>
            <T uz={"Qo'shish"} en={"Add"} />
          </button>
        </div>
      </div>
      {message && (
        <p role="status" className={`mt-3 text-sm ${message.ok ? "text-good" : "text-bad"}`}>
          {message.text}
        </p>
      )}
    </section>
  );
}

export function ResultsView({ units }: { units: IndexUnit[] }) {
  const titleOf = useTitle();
  const en = useEn();
  const progress = useProgress();
  const titles = useMemo(
    () => Object.fromEntries(units.flatMap((unit) => unit.lessons.map((lesson) => [lesson.code, lesson.titleUz]))),
    [units],
  );
  const lessons = units.flatMap((unit) => unit.lessons);
  const totalBank = lessons.reduce((sum, lesson) => sum + lesson.bank, 0);
  const solved = lessons.reduce((sum, lesson) => sum + solvedCount(progress, lesson.code), 0);
  const mistakes = mistakesOf(progress).filter((row) => titles[row.code]);
  const done = lessons.filter((lesson) => progress.done[lesson.code]).length;
  const tried = Object.values(progress.bank).reduce((sum, rows) => sum + Object.keys(rows).length, 0);
  const solvedShare = tried ? Math.round((solved / tried) * 100) : 0;

  const byLesson = new Map<string, typeof mistakes>();
  for (const row of mistakes) byLesson.set(row.code, [...(byLesson.get(row.code) ?? []), row]);

  return (
    <>
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat value={solved} label={(en ? `practice questions solved (of ${totalBank})` : `bank savoli yechildi (${totalBank} tadan)`)} tone="text-good" />
        <Stat value={mistakes.length} label={(en ? "questions waiting to be redone" : "savol qayta ishlashni kutmoqda")} tone={mistakes.length ? "text-bad" : "text-heading"} />
        <Stat value={`${solvedShare}%`} label={(en ? "solved out of attempted" : "urinilgan savollardan yechilgani")} />
        <Stat value={`${done}/${lessons.length}`} label={(en ? "lessons marked done" : "dars o'tildi deb belgilangan")} />
      </dl>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/mashq?rejim=xato" className={mistakes.length ? "btn-primary h-11 px-4" : "btn h-11 px-4"}>
          <Target className="size-5" aria-hidden />{" "}<T uz={"Xatolarimni ishlash ("} en={"Work on my mistakes ("} />{mistakes.length})
        </Link>
        {progress.last && titles[progress.last] && (
          <Link href={`/mashq?dars=${progress.last}`} className="btn h-11 px-4">
            <T uz={`${progress.last}-dars savollarini yechish`} en={`Practise lesson ${progress.last}`} /> <ArrowRight className="size-4" aria-hidden />
          </Link>
        )}
      </div>

      <section className="mt-10" aria-labelledby="mistakes">
        <h2 id="mistakes" className="font-serif text-2xl text-heading">
          <T uz={"Xatolarim"} en={"My mistakes"} />
        </h2>
        {mistakes.length === 0 ? (
          <p className="card mt-4 p-5 text-ink-muted">
            <T uz={"Hozircha xato yo'q. Noto'g'ri javob berilgan yoki yechimi ochilgan savollar shu yerda paydo bo'ladi."} en={"No mistakes yet. Questions you answer wrong, or whose solution you open, appear here."} />
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {[...byLesson.entries()]
              .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
              .map(([code, rows]) => (
                <li key={code} className="card flex flex-wrap items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-heading">
                      {code}. {titleOf(code, titles[code])}
                    </p>
                    <p className="mt-1 flex flex-wrap gap-1.5 text-xs">
                      {rows.map((row) => (
                        <span
                          key={row.id}
                          className={`inline-flex items-center gap-0.5 rounded border px-1.5 py-0.5 ${
                            row.status === "seen" ? "border-warn/40 text-warn" : "border-bad/40 text-bad"
                          }`}
                          title={row.status === "seen" ? (en ? "Solution viewed" : "Yechim ko'rilgan") : (en ? "Wrong answer" : "Noto'g'ri javob")}
                        >
                          {row.status === "seen" ? <Eye className="size-3" aria-hidden /> : <X className="size-3" aria-hidden />}#{row.id}
                        </span>
                      ))}
                    </p>
                  </div>
                  <Link href={`/dars/${code}#tushuntirish`} className="btn h-9 text-sm">
                    <T uz={"Mavzuni qayta o'qish"} en={"Read the topic again"} />
                  </Link>
                </li>
              ))}
          </ul>
        )}
      </section>

      <section className="mt-10" aria-labelledby="lessons">
        <h2 id="lessons" className="font-serif text-2xl text-heading">
          <T uz={"Darslar bo'yicha"} en={"By lesson"} />
        </h2>
        <div className="mt-4 space-y-6">
          {units.map((unit) => (
            <div key={unit.code}>
              <p className="text-xs font-bold tracking-wide text-brand">
                {en ? "UNIT " + unit.code : unit.code + "-BO'LIM"} · {titleOf("u" + unit.code, unit.titleUz).toUpperCase()}
              </p>
              <ul className="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
                {unit.lessons.map((lesson) => {
                  const count = solvedCount(progress, lesson.code);
                  const share = lesson.bank ? count / lesson.bank : 0;
                  return (
                    <li key={lesson.code}>
                      <Link href={`/mashq?dars=${lesson.code}`} className="flex items-center gap-3 px-3 py-2.5 hover:bg-hover">
                        <span className="w-10 shrink-0 text-sm font-semibold text-brand tabular-nums">{lesson.code}</span>
                        <span className="min-w-0 flex-1 truncate text-sm text-ink">{titleOf(lesson.code, lesson.titleUz)}</span>
                        {progress.done[lesson.code] && <Check className="size-4 shrink-0 text-good" aria-label={(en ? "Done" : "O'tilgan")} />}
                        <span className="hidden h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-hover sm:block" aria-hidden>
                          <span className="block h-full rounded-full bg-good" style={{ width: `${share * 100}%` }} />
                        </span>
                        <span className="w-14 shrink-0 text-right text-xs text-ink-muted tabular-nums">
                          {count}/{lesson.bank}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <Transfer />
    </>
  );
}
