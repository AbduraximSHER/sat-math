"use client";

import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import { FileDown, Printer, Shuffle } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { usePrefs } from "@/components/prefs";
import { toggleKeys, useTeacherData } from "@/components/teacher-key";
import { M } from "@/components/text";
import { COUNTS, LEVELS, LEVEL_LABEL, parseCount, parseLevels, type Level } from "@/lib/worksheet";
import type { Answers, WorksheetDoc } from "@/lib/worksheet-docx";

type Option = { code: string; label: string; labelEn: string; unit: string; unitEn: string };

const answersUrl = (codes: string[]) => `/api/keys?codes=${encodeURIComponent(codes.join(","))}`;

type Props = { lessons: Option[]; doc: Omit<WorksheetDoc, "lang" | "answers">; fileName: string };

export function WorksheetControls({ lessons, doc, fileName }: Props) {
  const en = useEn();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function set(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [name, value] of Object.entries(changes)) {
      if (value === null || value === "") next.delete(name);
      else next.set(name, value);
    }
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }

  const from = params.get("dars") ?? "0.1";
  const to = params.get("gacha") ?? from;
  const levels = parseLevels(params.get("daraja"));
  const count = parseCount(params.get("soni"));

  function toggleLevel(level: Level) {
    const next = LEVELS.filter((item) => (item === level ? !levels.includes(item) : levels.includes(item)));
    if (next.length) set({ daraja: next.length === LEVELS.length ? null : next.join(",") });
  }

  const units = Array.from(new Set(lessons.map((lesson) => lesson.unit)));
  const field = "h-9 rounded-lg border border-line bg-surface px-2 text-sm text-ink";

  return (
    <div className="no-print card mt-5 mb-8 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
      {(
        [
          [(en ? "Lesson" : "Dars"), from, (code: string) => set({ dars: code, gacha: null })],
          [(en ? "Up to which lesson" : "Qaysi darsgacha"), to, (code: string) => set({ gacha: code === from ? null : code })],
        ] as const
      ).map(([label, value, onPick]) => (
        <label key={label} className="text-xs font-semibold text-ink-muted sm:col-span-2">
          {label}
          <select className={`${field} mt-1 w-full`} value={value} onChange={(event) => onPick(event.target.value)}>
            {units.map((unit) => (
              <optgroup key={unit} label={en ? (lessons.find((lesson) => lesson.unit === unit)?.unitEn ?? unit) : unit}>
                {lessons
                  .filter((lesson) => lesson.unit === unit)
                  .map((lesson) => (
                    <option key={lesson.code} value={lesson.code}>
                      {lesson.code}. {en ? lesson.labelEn : lesson.label}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
      ))}
      <fieldset className="sm:col-span-2">
        <legend className="text-xs font-semibold text-ink-muted"><T uz={"Daraja"} en={"Level"} /></legend>
        <div className="mt-1 flex gap-2">
          {LEVELS.map((level) => (
            <button
              key={level}
              type="button"
              aria-pressed={levels.includes(level)}
              onClick={() => toggleLevel(level)}
              className={`h-9 flex-1 rounded-lg border px-2 text-sm font-semibold ${
                levels.includes(level) ? "border-brand bg-say-bg text-heading" : "border-line bg-surface text-ink-muted"
              }`}
            >
              {en ? { oson: "Easy", orta: "Medium", sat: "SAT" }[level] : LEVEL_LABEL[level]}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="text-xs font-semibold text-ink-muted">
        <T uz={"Savollar soni"} en={"Number of questions"} />
        <select className={`${field} mt-1 w-full`} value={count} onChange={(event) => set({ soni: event.target.value })}>
          {Array.from(new Set([...COUNTS, count])).sort((a, b) => a - b).map((count) => (
            <option key={count} value={count}>
              {count}{en ? "" : " ta"}
            </option>
          ))}
        </select>
      </label>
      <label className="text-xs font-semibold text-ink-muted">
        <T uz={"Ish joyi"} en={"Work space"} />
        <select className={`${field} mt-1 w-full`} value={params.get("joy") ?? "keng"} onChange={(event) => set({ joy: event.target.value })}>
          <option value="keng">{en ? "Wide" : "Keng"}</option>
          <option value="ixcham">{en ? "Compact" : "Ixcham"}</option>
        </select>
      </label>
      <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-4">
        <button type="button" className="btn h-9" onClick={() => set({ variant: String(Math.floor(Math.random() * 9000) + 1000) })}>
          <Shuffle className="size-4" aria-hidden />{" "}<T uz={"Yangi variant"} en={"New version"} />
        </button>
        {params.get("variant") && (
          <button type="button" className="btn h-9" onClick={() => set({ variant: null })}>
            <T uz={"Bank tartibi"} en={"Bank order"} />
          </button>
        )}
        <button type="button" className="btn h-9 sm:ml-auto" onClick={() => window.print()}>
          <Printer className="size-4" aria-hidden />{" "}<T uz={"Chop etish"} en={"Print"} />
        </button>
        <WordButton doc={doc} fileName={fileName} />
      </div>
    </div>
  );
}

/** Download the worksheet as Word. The answer page is added while the teacher key is open. */
function WordButton({ doc, fileName }: Omit<Props, "lessons">) {
  const { lang } = usePrefs();
  const keys = useTeacherData<{ answers: Answers }>(answersUrl(doc.sections.map((section) => section.code)));
  const answers = keys.data?.answers ?? null;

  async function download() {
    const { worksheetDocx } = await import("@/lib/worksheet-docx");
    const type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    const url = URL.createObjectURL(new Blob([worksheetDocx({ ...doc, lang, answers })], { type }));
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  return (
    <>
      <button type="button" className="btn-primary h-9" disabled={keys.state === "loading"} onClick={() => void download()}>
        <FileDown className="size-4" aria-hidden />{" "}<T uz={"Word yuklab olish"} en={"Download Word"} />
      </button>
      <p className="w-full text-right text-xs text-ink-muted" role="status">
        {keys.state === "ready" && <T uz={"Word faylga javoblar sahifasi ham qo'shiladi."} en={"An answer page is added to the Word file."} />}
        {keys.state === "loading" && <T uz={"Javoblar yuklanmoqda…"} en={"Loading the answers…"} />}
        {keys.state === "error" && <T uz={"Javoblarni yuklab bo'lmadi. Fayl javobsiz chiqadi."} en={"Could not load the answers. The file will have none."} />}
        {keys.state === "off" && (
          <>
            <T uz={"Fayl javobsiz chiqadi."} en={"The file will have no answers."} />{" "}
            <button type="button" className="font-semibold text-brand underline" onClick={() => void toggleKeys()}>
              <T uz={"Javoblarni qo'shish (o'qituvchi)"} en={"Add answers (teacher)"} />
            </button>
          </>
        )}
      </p>
    </>
  );
}

/** The answer page, printed after the questions, only while the teacher key is open. */
export function WorksheetKey({ sections }: { sections: { code: string; ids: string[] }[] }) {
  const keys = useTeacherData<{ answers: Answers }>(answersUrl(sections.map((section) => section.code)));
  if (keys.state === "off") {
    return (
      <p className="no-print mt-8 rounded-lg border border-dashed border-line p-4 text-sm text-ink-muted">
        <T uz={"Javoblar sahifasi kerak bo'lsa, yuqoridagi"} en={"If you need an answer page, open the"} />{" "}<strong><T uz={"Kalit"} en={"Key"} /></strong>{" "}<T uz={"tugmasini oching. U chop etishda va Word faylda alohida varaqqa tushadi."} en={"button above. It goes on a separate page when printing and in the Word file."} />
      </p>
    );
  }
  if (keys.state === "error") return <p className="no-print mt-8 text-sm text-bad"><T uz={"Javoblarni yuklab bo'lmadi."} en={"Could not load the answers."} /></p>;
  const answers = keys.data?.answers;
  if (!answers) return <p className="no-print mt-8 text-sm text-ink-muted"><T uz={"Kalit yuklanmoqda…"} en={"Loading the key…"} /></p>;
  const rows = sections.flatMap(({ code, ids }) => ids.map((id) => ({ code, id })));
  return (
    <section className="print-break mt-12 border-t border-line pt-6">
      <h2 className="font-serif text-xl text-heading"><T uz={"Javoblar · O'qituvchi uchun"} en={"Answers · for the teacher"} /></h2>
      <ol className="mt-4 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
        {rows.map(({ code, id }, index) => (
          <li key={`${code}-${id}`} className="avoid-break">
            <span className="font-semibold text-heading">{index + 1}.</span> <M>{answers[code]?.[id] ?? "—"}</M>
            <span className="ml-1 text-xs text-ink-muted">
              {sections.length > 1 && `${code} `}#{id}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
