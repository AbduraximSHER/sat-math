"use client";

import { CheckCircle2, ClipboardList, Mail, Megaphone, UserRound, X } from "lucide-react";
import { HOLD_MESSAGE } from "@/lib/test-lock";
import Link from "next/link";
import { useEffect, useState } from "react";
import { loadAccount, markRead, useAccount, type AssignmentView } from "@/lib/account";
import { readItem, writeItem } from "@/lib/local-store";

/** Loads the account once; signed-in students then sync on every change. */
export function AccountBoot() {
  useEffect(() => {
    void loadAccount();
  }, []);
  return null;
}

/** Header button: the student's name when signed in, otherwise "Kirish". */
export function AccountButton() {
  const { me } = useAccount();
  if (me && !me.database) return null;
  const student = me?.student;
  return (
    <Link
      href="/kirish"
      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-sm font-semibold text-ink hover:bg-hover"
      title={student ? `${student.name} · ${student.className}` : "Sinfga kirish"}
    >
      <UserRound className="size-4" aria-hidden />
      <span className="hidden max-w-[9rem] truncate sm:inline">{student ? student.name.split(" ")[0] : "Kirish"}</span>
    </Link>
  );
}

const DISMISSED = "sat-dismissed-notes";

/** The newest announcements for everyone, or for the student's class. Each can be hidden on this device. */
export function AnnouncementBar() {
  const { me } = useAccount();
  const [hidden, setHidden] = useState<number[]>([]);
  useEffect(() => {
    try {
      setHidden(JSON.parse(readItem(DISMISSED) ?? "[]") as number[]);
    } catch {
      setHidden([]);
    }
  }, []);
  const notes = (me?.announcements ?? []).filter((note) => !hidden.includes(note.id)).slice(0, 2);
  const unread = me?.student ? (me.messages ?? []).filter((row) => row.read_at === null).slice(0, 3) : [];
  if (!notes.length && !unread.length) return null;
  return (
    <div className="no-print mb-6 space-y-2">
      {unread.map((message) => (
        <div key={`m${message.id}`} role="status" className="flex items-start gap-3 rounded-lg border border-brand/40 bg-surface-2 px-4 py-3 text-sm">
          <Mail className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
          <p className="flex-1 leading-relaxed whitespace-pre-line text-ink">
            <span className="mr-1 font-semibold text-heading">Ustozingizdan shaxsiy xabar:</span>
            {message.text}
          </p>
          <button type="button" className="btn h-7 shrink-0 px-2 text-xs" onClick={() => void markRead(message.id)}>
            O&apos;qidim
          </button>
        </div>
      ))}
      {notes.map((note) => (
        <div key={note.id} role="status" className="flex items-start gap-3 rounded-lg border border-gold/40 bg-key-bg px-4 py-3 text-sm">
          <Megaphone className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden />
          <p className="flex-1 leading-relaxed whitespace-pre-line text-ink">
            {note.class_id !== null && <span className="mr-1 font-semibold text-heading">Sinfingizga:</span>}
            {note.text}
          </p>
          <button
            type="button"
            className="text-ink-muted hover:text-ink"
            aria-label="Yashirish"
            onClick={() => {
              const next = [...hidden, note.id].slice(-50);
              setHidden(next);
              writeItem(DISMISSED, JSON.stringify(next));
            }}
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}

export function assignmentHref(row: { kind: string; ref: string }): string {
  if (row.kind === "lesson") return `/mashq?dars=${row.ref}`;
  if (row.kind === "sat") return `/mashq/sat?mavzu=${row.ref}`;
  return `/test/${row.ref}`;
}

const MONTHS = ["yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avg", "sen", "okt", "noy", "dek"];
export function shortDay(day: string): string {
  const [, month, date] = day.split("-").map(Number);
  return `${date}-${MONTHS[month - 1]}`;
}

function AssignmentRow({ row }: { row: AssignmentView }) {
  const { done, target, complete, score } = row.status;
  return (
    <li>
      <Link href={assignmentHref(row)} className="card flex items-center gap-3 p-3 hover:border-brand">
        {complete ? <CheckCircle2 className="size-5 shrink-0 text-good" aria-hidden /> : <ClipboardList className="size-5 shrink-0 text-brand" aria-hidden />}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-heading">{row.title}</span>
          <span className="text-xs text-ink-muted">
            {row.kind === "test" ? (score ? `Natija: ${score}` : "Hali topshirilmagan") : `${done}/${target} ta to'g'ri`}
            {row.due && ` · muddat ${shortDay(row.due)}`}
          </span>
        </span>
        {row.kind !== "test" && (
          <span className="h-1.5 w-16 overflow-hidden rounded-full bg-hover">
            <span className={`block h-full rounded-full ${complete ? "bg-good" : "bg-brand"}`} style={{ width: `${(done / target) * 100}%` }} />
          </span>
        )}
      </Link>
    </li>
  );
}

/** The student's class assignments, open ones first. Shown only to signed-in students. */
export function AssignmentsPanel() {
  const { me } = useAccount();
  if (!me?.student) return null;
  if (me.testLock?.hold) {
    return (
      <section className="mt-6" aria-labelledby="topshiriqlar">
        <h3 id="topshiriqlar" className="font-serif text-xl text-heading">
          Topshiriqlar · {me.student.className}
        </h3>
        <p className="card mt-3 p-4 text-sm text-ink" role="status">
          🔒 {HOLD_MESSAGE}
        </p>
      </section>
    );
  }
  const rows = [...(me.assignments ?? [])].sort((a, b) => Number(a.status.complete) - Number(b.status.complete));
  return (
    <section className="mt-6" aria-labelledby="topshiriqlar">
      <div className="flex items-baseline justify-between">
        <h3 id="topshiriqlar" className="font-serif text-xl text-heading">
          Topshiriqlar · {me.student.className}
        </h3>
        <Link href="/kirish" className="text-sm text-brand hover:underline">
          {me.student.name}
        </Link>
      </div>
      {rows.length ? (
        <ul className="mt-3 space-y-2">
          {rows.map((row) => (
            <AssignmentRow key={row.id} row={row} />
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-ink-muted">Hozircha topshiriq yo&apos;q.</p>
      )}
    </section>
  );
}

/** The teacher's private messages to this student, newest first. Shown on the sign-in page. */
export function MessagesPanel() {
  const { me } = useAccount();
  const rows = me?.student ? [...(me.messages ?? [])].sort((a, b) => b.created_at - a.created_at) : [];
  if (!rows.length) return null;
  return (
    <section className="mt-6" aria-labelledby="xabarlar">
      <h3 id="xabarlar" className="font-serif text-xl text-heading">
        Ustozdan xabarlar
      </h3>
      <ul className="mt-3 space-y-2">
        {rows.map((row) => (
          <li key={row.id} className={`card p-3 text-sm ${row.read_at === null ? "border-brand" : ""}`}>
            <p className="leading-relaxed whitespace-pre-line text-ink">{row.text}</p>
            <p className="mt-1 flex items-center gap-2 text-xs text-ink-muted">
              {new Date(row.created_at).toLocaleDateString("en-GB")}
              {row.read_at === null && (
                <button type="button" className="text-brand hover:underline" onClick={() => void markRead(row.id)}>
                  O&apos;qilgan deb belgilash
                </button>
              )}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
