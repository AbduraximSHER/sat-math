"use client";

import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import { ArrowRight, Check, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { M, Prompt } from "@/components/text";
import type { Choice } from "@/lib/guide";
import { ReportButton } from "@/components/report-button";
import { recordSatResult } from "@/lib/progress";

export type SatItem = {
  id: string;
  topic: string;
  domain: string;
  skill: string;
  level: number;
  promptEn: string;
  promptUz: string;
  choices: Choice[];
};

type Checked = { result: "correct" | "incorrect"; correct: string; answer: string; solutionEn: string; solutionUz: string };

export const SAT_LEVEL_LABEL: React.ReactNode[] = ["", <T key="1" uz="Oson" en="Easy" />, <T key="2" uz="O'rta" en="Medium" />, <T key="3" uz="Qiyin" en="Hard" />];

function ChoiceButton({ choice, picked, checked, onPick }: { choice: Choice; picked: boolean; checked: Checked | null; onPick: () => void }) {
  const isRight = checked?.correct === choice.letter;
  const isWrongPick = checked && picked && !isRight;
  const tone = isRight
    ? "border-good bg-good-bg"
    : isWrongPick
      ? "border-bad bg-bad-bg"
      : picked
        ? "border-selected bg-hover"
        : "border-line bg-surface hover:bg-hover";
  const badge = isRight
    ? "border-good bg-good text-paper"
    : isWrongPick
      ? "border-bad bg-bad text-paper"
      : picked
        ? "border-selected bg-selected text-on-selected"
        : "border-line text-ink";
  return (
    <button
      type="button"
      role="radio"
      aria-checked={picked}
      disabled={!!checked}
      onClick={onPick}
      className={`flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors disabled:cursor-default ${tone}`}
    >
      <span className={`grid size-7 shrink-0 place-items-center rounded-full border text-sm font-bold ${badge}`}>
        {isRight ? <Check className="size-4" aria-hidden /> : isWrongPick ? <X className="size-4" aria-hidden /> : choice.letter}
      </span>
      <span className="pt-0.5">
        <span lang="en" className="lang-en">
          <M>{choice.en}</M>
        </span>
        {choice.uz !== choice.en && (
          <>
            <span className="lang-both text-ink-muted"> / </span>
            <span lang="uz" className="lang-uz text-uz">
              <M>{choice.uz}</M>
            </span>
          </>
        )}
      </span>
    </button>
  );
}

/**
 * One SAT-style question: pick A to D, check on the server, read the worked
 * solution. Records the result (and so the review schedule) on this device.
 * Mount with key={item.id} so each question starts fresh.
 */
export function SatQuestion({
  item,
  label,
  badge,
  onChecked,
  onNext,
  nextLabel,
}: {
  item: SatItem;
  label: string;
  badge?: React.ReactNode;
  onChecked?: (correct: boolean) => void;
  onNext: () => void;
  nextLabel?: string;
}) {
  const en = useEn();
  const [picked, setPicked] = useState("");
  const [checked, setChecked] = useState<Checked | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const nextButton = useRef<HTMLButtonElement>(null);

  const check = useCallback(async () => {
    if (!picked || checked || busy) return;
    setBusy(true);
    setError(false);
    try {
      const response = await fetch("/api/sat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, choice: picked }),
      });
      if (!response.ok) throw new Error(String(response.status));
      const verdict = (await response.json()) as Checked;
      setChecked(verdict);
      recordSatResult(item.id, verdict.result === "correct");
      onChecked?.(verdict.result === "correct");
      requestAnimationFrame(() => nextButton.current?.focus());
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }, [picked, checked, busy, item.id, onChecked]);

  // Keyboard: A–D (or 1–4) to pick, Enter to check and then to go on.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, [role=dialog]")) return;
      const key = event.key.toUpperCase();
      const index = "ABCD".includes(key) ? "ABCD".indexOf(key) : "1234".indexOf(key);
      if (key.length === 1 && index >= 0 && !checked) {
        setPicked(item.choices[index]?.letter ?? "");
        event.preventDefault();
      } else if (event.key === "Enter" && (target.tagName !== "BUTTON" || target.getAttribute("role") === "radio")) {
        // On a focused choice, Enter checks the answer instead of un-picking that choice.
        event.preventDefault();
        if (checked) onNext();
        else void check();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [checked, item.choices, check, onNext]);

  return (
    <article className="card mt-3 p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
        <span className="text-brand">{label}</span>
        <span className="chip py-0">{SAT_LEVEL_LABEL[item.level]}</span>
        {badge}
      </div>
      <div className="text-lg">
        <Prompt en={item.promptEn} uz={item.promptUz} />
      </div>
      <div className="mt-4 space-y-2" role="radiogroup" aria-label={(en ? "Answer options" : "Javob variantlari")}>
        {item.choices.map((choice) => (
          <ChoiceButton
            key={choice.letter}
            choice={choice}
            picked={picked === choice.letter}
            checked={checked}
            onPick={() => setPicked(picked === choice.letter ? "" : choice.letter)}
          />
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-bad">
          <T uz={"Tekshirib bo'lmadi. Internet aloqasini tekshirib, qayta bosing."} en={"Could not check. Check your connection and press again."} />
        </p>
      )}

      {checked && (
        <div className="mt-4">
          <p role="status" className={`flex items-center gap-1.5 font-semibold ${checked.result === "correct" ? "text-good" : "text-bad"}`}>
            {checked.result === "correct" ? (
              <>
                <Check className="size-4" aria-hidden />{" "}<T uz={"To'g'ri!"} en={"Correct!"} />
              </>
            ) : (
              <>
                <X className="size-4" aria-hidden />{" "}<T uz={"Xato. To'g'ri javob:"} en={"Wrong. The right answer:"} />{" "}{checked.correct}
              </>
            )}
          </p>
          <div className="mt-2 rounded-lg border border-gold/30 bg-key-bg p-3">
            <p className="font-semibold text-heading">
              <span className="mr-1.5 text-xs font-bold tracking-widest text-gold"><T uz={"YECHIM"} en={"SOLUTION"} /></span>
              <M>{checked.answer}</M>
            </p>
            <p lang="uz" className="lang-uz mt-1 text-[0.95rem] leading-relaxed text-uz">
              <M>{checked.solutionUz}</M>
            </p>
            <p lang="en" className="lang-en mt-1 text-[0.95rem] leading-relaxed">
              <M>{checked.solutionEn}</M>
            </p>
          </div>
          <div className="mt-2">
            <ReportButton key={item.id} kind="sat" refId={item.id} />
          </div>
          {checked.result !== "correct" && (
            <Link href={`/dars/${item.skill}`} className="mt-2 inline-block text-sm font-semibold text-brand hover:underline">
              <T uz={"Mavzuni takrorlash:"} en={"Review the topic:"} />{" "}<T uz={`${item.skill}-dars →`} en={`lesson ${item.skill} →`} />
            </Link>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        {checked ? (
          <button ref={nextButton} type="button" className="btn-primary" onClick={onNext}>
            {nextLabel ?? (en ? "Next question" : "Keyingi savol")} <ArrowRight className="size-4" aria-hidden />
          </button>
        ) : (
          <>
            <button type="button" className="btn-primary" onClick={() => void check()} disabled={!picked || busy}>
              {busy ? "…" : <T uz={"Tekshirish"} en={"Check"} />}
            </button>
            <button type="button" className="btn" onClick={onNext}>
              <T uz={"O'tkazib yuborish"} en={"Skip"} />
            </button>
          </>
        )}
        <span className="ml-auto hidden text-xs text-ink-muted sm:inline">
          <kbd className="rounded border border-line px-1">A</kbd>–<kbd className="rounded border border-line px-1">D</kbd>{" "}<T uz={"tanlash,"} en={"select,"} />{" "}
          <kbd className="rounded border border-line px-1">Enter</kbd>{" "}<T uz={"tekshirish"} en={"check"} />
        </span>
      </div>
    </article>
  );
}
