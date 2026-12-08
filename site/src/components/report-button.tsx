"use client";

import { Flag } from "lucide-react";
import { useState } from "react";

/**
 * "Xato bormi?": lets a student tell the teacher that a question, its answer or
 * its solution looks wrong. The report lands in the admin panel's "Xatolar" tab.
 */
export function ReportButton({ kind, refId }: { kind: "bank" | "sat"; refId: string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");

  if (state === "sent") return <p className="no-print text-xs text-good">Rahmat! Ustoz tekshiradi.</p>;
  if (!open)
    return (
      <button type="button" className="no-print inline-flex items-center gap-1 text-xs text-ink-muted hover:text-ink hover:underline" onClick={() => setOpen(true)}>
        <Flag className="size-3" aria-hidden /> Xato bormi?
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
        placeholder="Nima xato? Masalan: javob 12 bo'lishi kerak, chunki…"
        aria-label="Xato haqida"
      />
      <div className="flex items-center gap-2">
        <button type="submit" className="btn-primary h-8 px-3 text-xs" disabled={state === "busy"}>
          Yuborish
        </button>
        <button type="button" className="btn h-8 px-3 text-xs" onClick={() => setOpen(false)}>
          Bekor qilish
        </button>
        {state === "error" && <span className="text-xs text-bad">Yuborib bo&apos;lmadi. Keyinroq urinib ko&apos;ring.</span>}
      </div>
    </form>
  );
}
