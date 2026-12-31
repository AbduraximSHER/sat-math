"use client";

import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import { Flag } from "lucide-react";
import { useState } from "react";

/**
 * "Xato bormi?": lets a student tell the teacher that a question, its answer or
 * its solution looks wrong. The report lands in the admin panel's "Xatolar" tab.
 */
export function ReportButton({ kind, refId }: { kind: "bank" | "sat"; refId: string }) {
  const en = useEn();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");

  if (state === "sent") return <p className="no-print text-xs text-good"><T uz={"Rahmat! Ustoz tekshiradi."} en={"Thank you! Your teacher will check."} /></p>;
  if (!open)
    return (
      <button type="button" className="no-print inline-flex items-center gap-1 text-xs text-ink-muted hover:text-ink hover:underline" onClick={() => setOpen(true)}>
        <Flag className="size-3" aria-hidden />{" "}<T uz={"Xato bormi?"} en={"Found a mistake?"} />
      </button>
    );
  return (
    <form
      className="no-print space-y-2 rounded-lg border border-line bg-surface-2 p-2"
      onSubmit={async (event) => {
        event.preventDefault();
        setState("busy");
        const response = await fetch("/api/report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind, ref: refId, text }),
        }).catch(() => null);
        setState(response?.ok ? "sent" : "error");
      }}
    >
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        rows={2}
        maxLength={500}
        minLength={3}
        required
        autoFocus
        className="field w-full py-1.5 text-sm"
        placeholder={(en ? "What is wrong? For example: the answer should be 12 because…" : "Nima xato? Masalan: javob 12 bo'lishi kerak, chunki…")}
        aria-label={(en ? "About the mistake" : "Xato haqida")}
      />
      <div className="flex items-center gap-2">
        <button type="submit" className="btn-primary h-8 px-3 text-xs" disabled={state === "busy"}>
          <T uz={"Yuborish"} en={"Send"} />
        </button>
        <button type="button" className="btn h-8 px-3 text-xs" onClick={() => setOpen(false)}>
          <T uz={"Bekor qilish"} en={"Cancel"} />
        </button>
        {state === "error" && <span className="text-xs text-bad"><T uz={"Yuborib bo'lmadi. Keyinroq urinib ko'ring."} en={"Could not send. Try later."} /></span>}
      </div>
    </form>
  );
}
