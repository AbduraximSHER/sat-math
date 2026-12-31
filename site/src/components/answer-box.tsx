"use client";

import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import { BookOpen, Check, CircleAlert, Lightbulb, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { M } from "@/components/text";
import type { Hint, Verdict } from "@/lib/answer-check";
import { ReportButton } from "@/components/report-button";
import { markSolutionSeen, recordBankResult, triesFor, TRIES_BEFORE_SOLUTION, useProgress } from "@/lib/progress";

/** What to say when an answer is close but not in the accepted form. Uzbek first, English second. */
export const HINTS: Record<Hint, [string, string]> = {
  empty: ["Avval javob yozing.", "Type an answer first."],
  unreadable: ["Javobni o'qib bo'lmadi. Son yoki ifoda yozing: 3/4, −2, 2x + 1.", "Could not read that. Type a number or expression: 3/4, −2, 2x + 1."],
  "mixed-number": ["SAT aralash sonni qabul qilmaydi: 3 1/2 emas, 7/2 yoki 3.5 yozing.", "The SAT does not take mixed numbers: write 7/2 or 3.5, not 3 1/2."],
  "decimal-comma": ["SAT'da o'nli kasr nuqta bilan yoziladi: 3,5 emas, 3.5.", "The SAT uses a decimal point: 3.5, not 3,5."],
  "digit-spaces": ["Qiymat to'g'ri. SAT'da son bo'shliqsiz yoziladi: 5 000 emas, 5000.", "Right value. On the SAT, type the number without spaces: 5000, not 5 000."],
  simplify: ["Qiymat to'g'ri. Endi kasrni qisqartiring.", "Right value. Now simplify the fraction."],
  "more-digits": ["Juda qisqa yaxlitlangan. Kasr yozing yoki joyni to'ldiring: .6667.", "Rounded too short. Give the fraction or fill the space: .6667."],
  "use-decimal": ["Savol o'nli kasr so'rayapti.", "The question asks for a decimal."],
  "use-fraction": ["Savol kasr so'rayapti.", "The question asks for a fraction."],
  "use-percent": ["Bu birning ulushi. Foizda yozing: 0.25 emas, 25.", "That is a share of 1. Give the percent: 25, not 0.25."],
  "no-percent": ["Bu javob oddiy son, foiz emas.", "This answer is a number, not a percent."],
  "single-number": ["Hisobni oxirigacha yetkazing: bitta son yozing.", "Finish the arithmetic: give one number."],
  combine: ["Qavsni oching va o'xshash hadlarni birlashtiring.", "Expand and combine like terms."],
  factor: ["Ko'paytuvchilarga ajratib yozing: (x + 1)(x + 2) kabi.", "Write it factored, like (x + 1)(x + 2)."],
  radical: ["Ildizni soddalashtiring: √8 emas, 2√2.", "Simplify the radical: 2√2, not √8."],
  "use-pi": ["Javobda π bor: masalan 9π.", "The answer includes π, like 9π."],
  "both-values": ["Ikkala qiymatni ham yozing.", "Give both values."],
  inequality: ["Tengsizlik ko'rinishida yozing: x < 4 kabi.", "Write the inequality, like x < 4."],
};

type Solution = { answer: string; solutionEn: string; solutionUz: string };
type CheckResponse = Verdict & { solution?: Solution };
type Feedback = Verdict | { result: "error" };

function FeedbackLine({ feedback }: { feedback: Feedback }) {
  if (feedback.result === "correct") {
    return (
      <p role="status" className="flex items-center gap-1.5 text-sm font-semibold text-good">
        <Check className="size-4" aria-hidden />{" "}<T uz={"To'g'ri!"} en={"Correct!"} />{" "}<span className="font-normal text-ink-muted">Correct.</span>
      </p>
    );
  }
  if (feedback.result === "incorrect") {
    return (
      <p role="status" className="flex items-center gap-1.5 text-sm font-semibold text-bad">
        <X className="size-4" aria-hidden />{" "}<T uz={"Hali emas. Yana urinib ko'ring."} en={"Not yet. Try again."} />
        <span className="font-normal text-ink-muted">Not yet.</span>
      </p>
    );
  }
  if (feedback.result === "error") {
    return (
      <p role="status" className="text-sm text-bad">
        <T uz={"Tekshirib bo'lmadi. Internet aloqasini tekshiring."} en={"Could not check. Check your internet connection."} />
      </p>
    );
  }
  const [uz, en] = HINTS[feedback.hint];
  return (
    <p role="status" className="flex items-start gap-1.5 text-sm text-warn">
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>
        <span className="font-semibold">{uz}</span> <span className="text-ink-muted">{en}</span>
      </span>
    </p>
  );
}

export function SolutionPanel({ solution }: { solution: Solution }) {
  return (
    <div className="mt-3 rounded-lg border border-gold/30 bg-key-bg p-3">
      <p className="font-semibold text-heading">
        <span className="mr-1.5 text-xs font-bold tracking-widest text-gold"><T uz={"YECHIM"} en={"SOLUTION"} /></span>
        <M>{solution.answer}</M>
      </p>
      <p lang="uz" className="lang-uz mt-1 text-[0.95rem] leading-relaxed text-uz">
        <M>{solution.solutionUz}</M>
      </p>
      <p lang="en" className="lang-en mt-1 text-[0.95rem] leading-relaxed">
        <M>{solution.solutionEn}</M>
      </p>
      <p className="mt-2 text-xs text-ink-muted">
        <T uz={"Yechimni o'qing, keyin javobni o'zingiz yozing. Bu savol «Xatolarim» ro'yxatida qoladi, keyinroq yana yeching."} en={"Read the solution, then type the answer yourself. The question stays in “My mistakes”; solve it again later."} />
      </p>
    </div>
  );
}

/**
 * Type an answer, get a verdict from the server. After two wrong tries the
 * student may open the worked solution; that marks the item "seen", not solved.
 */
export function AnswerBox({
  code,
  id,
  autoFocus = false,
  onResult,
}: {
  code: string;
  id: string;
  autoFocus?: boolean;
  onResult?: (verdict: Verdict) => void;
}) {
  const en = useEn();
  const progress = useProgress();
  const pathname = usePathname();
  const status = progress.bank[code]?.[id];
  const tries = triesFor(progress, code, id);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [solution, setSolution] = useState<Solution | null>(null);
  const [lastWrong, setLastWrong] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setValue("");
    setFeedback(null);
    setSolution(null);
    setLastWrong("");
    if (autoFocus) input.current?.focus({ preventScroll: true });
  }, [code, id, autoFocus]);

  async function send(answer: string, reveal: boolean): Promise<CheckResponse | null> {
    setBusy(true);
    try {
      const response = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, id, answer, reveal }),
      });
      if (!response.ok) throw new Error(String(response.status));
      return (await response.json()) as CheckResponse;
    } catch {
      setFeedback({ result: "error" });
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!value.trim()) {
      setFeedback({ result: "format", hint: "empty" });
      return;
    }
    const verdict = await send(value, false);
    if (!verdict) return;
    setFeedback(verdict);
    if (verdict.result !== "format") recordBankResult(code, id, verdict.result === "correct");
    if (verdict.result === "incorrect") setLastWrong(value);
    onResult?.(verdict);
  }

  async function reveal() {
    // The server opens the solution only alongside a wrong answer, so send the last one.
    const verdict = await send(lastWrong || value || "?", true);
    if (verdict?.solution) {
      setSolution(verdict.solution);
      markSolutionSeen(code, id);
    } else if (verdict?.result === "correct") {
      setFeedback(verdict);
    }
  }

  // On the lesson page itself the help is an in-page jump; elsewhere it opens beside the practice.
  const onLesson = pathname === `/dars/${code}`;
  const canReveal = tries >= TRIES_BEFORE_SOLUTION && !solution && status !== "ok";
  const left = TRIES_BEFORE_SOLUTION - tries;

  return (
    <div className="no-print mt-3 space-y-2">
      <form onSubmit={submit} className="flex gap-2">
        <input
          ref={input}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setFeedback(null);
          }}
          placeholder={status === "ok" ? (en ? "Solved — you can try again" : "Yechilgan — yana sinash mumkin") : (en ? "Your answer" : "Javobingiz")}
          aria-label={(en ? `Answer to #${id}` : `#${id} javobi`)}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          inputMode="text"
          maxLength={80}
          className={`field h-10 py-1.5 ${
            feedback?.result === "correct" ? "border-good" : feedback?.result === "incorrect" ? "border-bad" : ""
          }`}
        />
        <button type="submit" className="btn-primary h-10 shrink-0 px-4" disabled={busy}>
          {busy ? "…" : <T uz={"Tekshirish"} en={"Check"} />}
        </button>
      </form>
      {feedback && <FeedbackLine feedback={feedback} />}
      {feedback?.result === "incorrect" && left > 0 && status !== "ok" && (
        <p className="text-xs text-ink-muted">
          <T uz={"Yana"} en={"After"} />{" "}{left}{" "}<T uz={"ta urinishdan keyin yechimni ko'rish mumkin bo'ladi."} en={"more tries you can see the solution."} />
        </p>
      )}
      {feedback?.result === "incorrect" && status !== "ok" && !solution && (
        <p>
          <Link
            href={`/dars/${code}#xatolar`}
            target={onLesson ? undefined : "_blank"}
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
          >
            <BookOpen className="size-3.5" aria-hidden /> <T uz={`${code}-darsdagi tez-tez uchraydigan xatolarni ko'ring`} en={`See the common mistakes in lesson ${code}`} />
          </Link>
        </p>
      )}
      {canReveal && (
        <button type="button" className="btn h-8 text-xs" onClick={reveal} disabled={busy}>
          <Lightbulb className="size-3.5" aria-hidden />{" "}<T uz={"Yechimni ko'rish"} en={"Show solution"} />
        </button>
      )}
      {solution && <SolutionPanel solution={solution} />}
      <ReportButton key={`${code}:${id}`} kind="bank" refId={`${code}:${id}`} />
    </div>
  );
}
