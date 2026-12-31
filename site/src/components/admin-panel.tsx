"use client";

import {
  ChartColumn,
  Copy,
  KeyRound,
  LogOut,
  Megaphone,
  Pencil,
  Plus,
  RefreshCw,
  School,
  Settings,
  Trash2,
  UserRound,
  X,
  ClipboardList,
  Download,
  FileText,
  Flag,
  CheckCircle2,
  Mail,
  Send,
  Smartphone,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { assignmentHref, shortDay } from "@/components/account";
import { ClassTab } from "@/components/admin-class";
import { LevelSteps, StageRows } from "@/components/placement-view";
import type { Assignment, AssignmentStatus, StudentSummary } from "@/lib/classroom";
import type { LessonWork } from "@/lib/gate";
import type { SkillRow } from "@/lib/insights";
import { levelInfo, type PlacementRecord } from "@/lib/placement";
import { classCsv, classReport, csvName, longDay, reportText } from "@/lib/report";
import { dayKey } from "@/lib/study";

type Option = { value: string; label: string };
export type AdminOptions = { lessons: Option[]; topics: Option[]; forms: Option[]; titles: Record<string, string> };

type Session = { database: boolean; setup: boolean; signedIn: boolean; needsTeacherPin?: boolean };
type StudentView = {
  id: number;
  name: string;
  lastSeen: number | null;
  hasPin: boolean;
  summary: StudentSummary;
  step?: (LessonWork & { code: string }) | null;
  /** Newest placement test level, 1 to 5. */
  placement?: { level: number; at: number } | null;
};
type ClassView = {
  id: number;
  name: string;
  code: string;
  created_at: number;
  /** The lesson from which lessons open one after another, or null when all are open. */
  gate?: string | null;
  students: StudentView[];
  assignments: (Assignment & { statuses: Record<string, AssignmentStatus> })[];
};
type Note = { id: number; class_id: number | null; text: string; created_at: number };
type ReportView = {
  id: number;
  kind: "bank" | "sat";
  ref: string;
  text: string;
  created_at: number;
  resolved_at: number | null;
  student: string | null;
  class_name: string | null;
  target: { title: string; promptUz: string; promptEn: string; href: string } | null;
};
type Data = {
  /** Full practice tests open only through "test" assignments (lib/test-lock.ts). */
  testLock?: boolean;
  /** "Close everything": no test or assignment opens to any student (lib/test-lock.ts). Missing means on. */
  hold?: boolean;
  stats: {
    classes: number;
    students: number;
    activeWeek: number;
    tests: number;
    averageScore: number | null;
    hardest: { code: string; correct: number; total: number; share: number }[];
  };
  classes: ClassView[];
  announcements: Note[];
  pushes?: PushView[];
  reports: ReportView[];
};
type PushView = { id: number; title: string; body: string; link: string; created_at: number };
type Tab = "stats" | "classes" | "lesson" | "report" | "tasks" | "notes" | "errors" | "settings";

const TABS: { id: Tab; label: string; icon: typeof School }[] = [
  { id: "stats", label: "Statistika", icon: ChartColumn },
  { id: "classes", label: "Sinflar", icon: School },
  { id: "lesson", label: "Darsda", icon: Zap },
  { id: "report", label: "Hisobot", icon: FileText },
  { id: "tasks", label: "Topshiriqlar", icon: ClipboardList },
  { id: "notes", label: "E'lonlar", icon: Megaphone },
  { id: "errors", label: "Xatolar", icon: Flag },
  { id: "settings", label: "Sozlamalar", icon: Settings },
];

async function call<T = Record<string, unknown>>(url: string, body?: unknown, method = body ? "POST" : "GET"): Promise<{ ok: boolean; status: number; data: T }> {
  const response = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = (await response.json().catch(() => ({}))) as T;
  return { ok: response.ok, status: response.status, data };
}

function ago(time: number | null): string {
  if (!time) return "hech qachon";
  const minutes = Math.round((Date.now() - time) / 60_000);
  if (minutes < 2) return "hozir";
  if (minutes < 60) return `${minutes} daqiqa oldin`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} soat oldin`;
  const days = Math.round(hours / 24);
  return days < 30 ? `${days} kun oldin` : new Date(time).toLocaleDateString("en-GB");
}

const percent = (share: number) => `${Math.round(share * 100)}%`;

type Act = (body: Record<string, unknown>, confirmText?: string) => Promise<boolean>;

/** Save a class table as a CSV file that opens in Excel or Google Sheets. */
function downloadCsv(klass: ClassView, titles: Record<string, string>) {
  const blob = new Blob([classCsv(klass, titles)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = csvName(klass.name, dayKey(Date.now()));
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------------------------------------------------------------------------
// Sign-in screens

function Gate({ session, onDone }: { session: Session; onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [teacherPin, setTeacherPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const setup = !session.setup;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (setup && password !== again) return setError("Parollar bir xil emas.");
    if (setup && password.length < 8) return setError("Parol kamida 8 belgidan iborat bo'lsin.");
    setBusy(true);
    const result = await call("/api/admin/session", { action: setup ? "setup" : "login", password, teacherPin });
    setBusy(false);
    if (result.ok) return onDone();
    const { error: code, minutes } = result.data as { error?: string; minutes?: number };
    setError(
      code === "locked"
        ? `Juda ko'p noto'g'ri urinish. ${minutes ?? 15} daqiqadan keyin qayta urinib ko'ring.`
        : code === "wrong"
        ? "Parol noto'g'ri."
        : code === "teacher-pin"
          ? "O'qituvchi PIN'i noto'g'ri."
          : code === "already-set"
            ? "Admin paroli allaqachon o'rnatilgan. Sahifani yangilang."
            : "Xatolik. Qayta urinib ko'ring.",
    );
  }

  return (
    <form onSubmit={submit} className="card mt-6 max-w-md space-y-4 p-5">
      <h2 className="font-serif text-2xl text-heading">{setup ? "Admin parolini o'rnating" : "Admin sifatida kirish"}</h2>
      {setup && (
        <p className="text-sm leading-relaxed text-ink-muted">
          Bu birinchi kirish. Tanlagan parolingiz bilan keyin faqat siz kirasiz. Uni xavfsiz joyda saqlang: tiklash uchun Cloudflare panelida
          bazadagi admin yozuvini o&apos;chirish kerak bo&apos;ladi.
        </p>
      )}
      {setup && session.needsTeacherPin && (
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold text-heading">O&apos;qituvchi PIN&apos;i (saytda o&apos;rnatilgan)</span>
          <input type="password" value={teacherPin} onChange={(event) => setTeacherPin(event.target.value)} className="field h-11" required />
        </label>
      )}
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-semibold text-heading">Parol</span>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete={setup ? "new-password" : "current-password"}
          className="field h-11"
          required
        />
      </label>
      {setup && (
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold text-heading">Parolni takrorlang</span>
          <input type="password" value={again} onChange={(event) => setAgain(event.target.value)} autoComplete="new-password" className="field h-11" required />
        </label>
      )}
      {error && (
        <p role="alert" className="text-sm text-bad">
          {error}
        </p>
      )}
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {busy ? "…" : setup ? "Parolni saqlash va kirish" : "Kirish"}
      </button>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Statistics

function Stats({ data, titles }: { data: Data; titles: Record<string, string> }) {
  const tiles = [
    ["Sinflar", data.stats.classes],
    ["O'quvchilar", data.stats.students],
    ["Shu hafta faol", data.stats.activeWeek],
    ["Topshirilgan testlar", data.stats.tests],
    ["O'rtacha test balli", data.stats.averageScore ?? "—"],
  ] as const;
  const allStudents = data.classes.flatMap((klass) => klass.students.map((student) => ({ ...student, className: klass.name })));
  const topToday = [...allStudents].sort((a, b) => b.summary.today - a.summary.today).filter((row) => row.summary.today > 0).slice(0, 5);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {tiles.map(([label, value]) => (
          <div key={label} className="card p-4">
            <p className="font-serif text-3xl tabular-nums text-heading">{value}</p>
            <p className="text-sm text-ink-muted">{label}</p>
          </div>
        ))}
      </div>
      <section className="card p-5">
        <h3 className="font-serif text-xl text-heading">Eng qiyin darslar</h3>
        <p className="text-sm text-ink-muted">Barcha o&apos;quvchilar javoblari bo&apos;yicha, kamida 5 ta javob bor darslar.</p>
        {data.stats.hardest.length ? (
          <ul className="mt-3 space-y-2">
            {data.stats.hardest.map((row) => (
              <li key={row.code} className="flex items-center gap-3 text-sm">
                <span className="w-10 font-bold tabular-nums text-brand">{row.code}</span>
                <Link href={`/dars/${row.code}`} className="min-w-0 flex-1 truncate text-heading hover:underline">
                  {titles[row.code] ?? row.code}
                </Link>
                <span className="h-2 w-24 overflow-hidden rounded-full bg-hover">
                  <span className={`block h-full rounded-full ${row.share < 0.5 ? "bg-bad" : row.share < 0.75 ? "bg-warn" : "bg-good"}`} style={{ width: percent(row.share) }} />
                </span>
                <span className="w-24 text-right tabular-nums text-ink-muted">
                  {row.correct}/{row.total} · {percent(row.share)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-ink-muted">Hali yetarli javob yo&apos;q.</p>
        )}
      </section>
      <section className="card p-5">
        <h3 className="font-serif text-xl text-heading">Bugun eng faollar</h3>
        {topToday.length ? (
          <ol className="mt-3 space-y-1 text-sm">
            {topToday.map((row) => (
              <li key={row.id} className="flex justify-between">
                <span>
                  {row.name} <span className="text-ink-muted">· {row.className}</span>
                </span>
                <span className="tabular-nums text-heading">{row.summary.today} ta savol</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-sm text-ink-muted">Bugun hali hech kim savol yechmagan.</p>
        )}
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// One student in detail

type Detail = {
  student: { id: number; name: string; class_name: string; created_at: number; last_seen: number | null };
  summary: StudentSummary;
  lessons: SkillRow[];
  exams: { form: number; finishedAt: number; score: { point: number; low: number; high: number; raw: number }; route: string }[];
  messages: { id: number; text: string; created_at: number; read_at: number | null }[];
  /** Time in the Android app (only while the app is open), by Tashkent day. */
  app?: { today: number; week: number; month: number; goal: number; days: { day: string; sec: number }[] };
  placement?: { latest: PlacementRecord | null; history: { at: number; level: number }[]; canTake: boolean; retake: boolean };
};

/** The student's placement test: level, stages, where to start, and a retake switch. */
function PlacementCard({ id, placement, titles, act, onChange }: { id: number; placement: NonNullable<Detail["placement"]>; titles: Record<string, string>; act: Act; onChange: () => void }) {
  const latest = placement.latest;
  const allow = async (value: boolean) => {
    if (await act({ type: "allowPlacementRetake", studentId: id, allow: value })) onChange();
  };
  return (
    <div>
      <p className="text-sm font-semibold text-heading">Daraja aniqlash testi</p>
      {!latest ? (
        <p className="mt-1 text-sm text-ink-muted">Hali topshirmagan. Havola: /daraja (sinfga kirgan holda).</p>
      ) : (
        <div className="mt-2 space-y-3 rounded-lg border border-line p-3 text-sm">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-serif text-xl text-heading">
              {latest.outcome.level}-daraja · {levelInfo(latest.outcome.level).uz}
            </p>
            <span className="text-xs text-ink-muted">{new Date(latest.at).toLocaleDateString("en-GB")}</span>
          </div>
          <LevelSteps level={latest.outcome.level} />
          <StageRows outcome={latest.outcome} />
          <p>
            <span className="text-ink-muted">Boshlash darsi: </span>
            {latest.outcome.start ? (
              <Link href={`/dars/${latest.outcome.start}`} className="font-semibold text-brand hover:underline">
                {latest.outcome.start}. {titles[latest.outcome.start]}
              </Link>
            ) : (
              "hamma bosqichdan o'tdi, to'liq testlar"
            )}
          </p>
          {latest.outcome.review.length > 0 && (
            <p>
              <span className="text-ink-muted">Takrorlash: </span>
              {latest.outcome.review.join(", ")}
            </p>
          )}
          {placement.history.length > 1 && (
            <p className="text-xs text-ink-muted">
              Oldingi urinishlar:{" "}
              {placement.history
                .slice(1)
                .map((row) => `${row.level}-daraja (${new Date(row.at).toLocaleDateString("en-GB")})`)
                .join(", ")}
            </p>
          )}
        </div>
      )}
      {latest &&
        (placement.retake ? (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-good">Qayta topshirishga ruxsat berilgan.</span>
            <button type="button" className="btn h-8" onClick={() => void allow(false)}>
              Bekor qilish
            </button>
          </div>
        ) : (
          <button type="button" className="btn mt-2 h-8" onClick={() => void allow(true)}>
            <RefreshCw className="size-3.5" aria-hidden /> Qayta topshirishga ruxsat
          </button>
        ))}
    </div>
  );
}

const minutes = (sec: number) => (sec >= 3600 ? `${Math.floor(sec / 3600)} soat ${Math.round((sec % 3600) / 60)} daq` : `${Math.round(sec / 60)} daq`);

/** The last 14 days in the app, today last, as bars; green where the student met their minutes goal. */
function AppTimeCard({ app }: { app: NonNullable<Detail["app"]> }) {
  const bySec = Object.fromEntries(app.days.map((row) => [row.day, row.sec]));
  const days = Array.from({ length: 14 }, (_, index) => {
    const key = new Date(Date.now() + 5 * 3_600_000 - (13 - index) * 86_400_000).toISOString().slice(0, 10);
    return { key, sec: bySec[key] ?? 0 };
  });
  const top = Math.max(60, app.goal * 60, ...days.map((row) => row.sec));
  return (
    <div>
      <p className="text-sm font-semibold text-heading">Ilovada o&apos;qish vaqti</p>
      <p className="text-xs text-ink-muted">Faqat SAT Math ilovasi ochiq turgan vaqt. Telefonning boshqa ilovalari hisoblanmaydi.</p>
      <div className="mt-2 grid grid-cols-3 gap-2 text-center text-sm">
        {[
          ["Bugun", minutes(app.today)],
          ["Bu hafta", minutes(app.week)],
          ["30 kun", minutes(app.month)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-surface-2 p-2">
            <p className="font-serif text-lg tabular-nums text-heading">{value}</p>
            <p className="text-xs text-ink-muted">{label}</p>
          </div>
        ))}
      </div>
      <div className="mt-2 flex h-16 items-end gap-1">
        {days.map((row) => (
          <div key={row.key} className="flex h-full flex-1 flex-col justify-end" title={`${row.key}: ${minutes(row.sec)}`}>
            <div
              className={`rounded-t ${app.goal && row.sec >= app.goal * 60 ? "bg-good" : row.sec ? "bg-brand/60" : "bg-hover"}`}
              style={{ height: `${Math.max(4, (row.sec / top) * 100)}%` }}
            />
          </div>
        ))}
      </div>
      {app.goal > 0 && <p className="mt-1 text-xs text-ink-muted">Kunlik maqsad: {app.goal} daqiqa</p>}
    </div>
  );
}

function StudentDrawer({ id, titles, act, onClose }: { id: number; titles: Record<string, string>; act: Act; onClose: () => void }) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [message, setMessage] = useState("");
  const load = useCallback(() => {
    void call<Detail>(`/api/admin/student?id=${id}&today=${dayKey(Date.now())}`).then((result) => result.ok && setDetail(result.data));
  }, [id]);
  useEffect(load, [load]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const s = detail?.summary;
  const top = s ? Math.max(1, s.goal, ...s.activity) : 1;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <aside role="dialog" aria-label="O'quvchi" className="h-full w-full max-w-xl overflow-y-auto bg-surface p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-serif text-2xl text-heading">{detail?.student.name ?? "…"}</p>
            {detail && (
              <p className="text-sm text-ink-muted">
                {detail.student.class_name} · oxirgi faollik {ago(detail.student.last_seen)}
              </p>
            )}
          </div>
          <button type="button" className="btn size-9 px-0" onClick={onClose} aria-label="Yopish">
            <X className="size-4" aria-hidden />
          </button>
        </div>
        {!detail || !s ? (
          <p className="mt-6 text-ink-muted">Yuklanmoqda…</p>
        ) : (
          <div className="mt-5 space-y-6">
            <div className="grid grid-cols-3 gap-2 text-center text-sm">
              {[
                ["Bugun", `${s.today}/${s.goal}`],
                ["Seriya", `${s.streak} kun`],
                ["Takrorlash", s.reviewsDue],
                ["Bank yechilgan", s.bankSolved],
                ["SAT to'g'ri", `${s.satCorrect}/${s.satAnswered}`],
                ["Eng yaxshi test", s.bestScore ?? "—"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg bg-surface-2 p-2">
                  <p className="font-serif text-xl tabular-nums text-heading">{value}</p>
                  <p className="text-xs text-ink-muted">{label}</p>
                </div>
              ))}
            </div>
            {(s.examDate || s.scoreTarget) && (
              <p className="text-sm text-ink-muted">
                {s.examDate && <>SAT sanasi: {s.examDate}</>}
                {s.examDate && s.scoreTarget && " · "}
                {s.scoreTarget && (
                  <>
                    Maqsad bali: {s.scoreTarget}
                    {s.bestScore !== null && (s.bestScore >= s.scoreTarget ? " (erishgan)" : ` (yana ${s.scoreTarget - s.bestScore} ball)`)}
                  </>
                )}
              </p>
            )}
            <div>
              <p className="text-sm font-semibold text-heading">Oxirgi 14 kun</p>
              <div className="mt-2 flex h-20 items-end gap-1">
                {s.activity.map((count, index) => (
                  <div key={index} className="flex h-full flex-1 flex-col justify-end" title={`${count} ta`}>
                    <div className={`rounded-t ${count >= s.goal ? "bg-good" : count ? "bg-brand/60" : "bg-hover"}`} style={{ height: `${Math.max(4, (count / top) * 100)}%` }} />
                  </div>
                ))}
              </div>
            </div>
            {detail.placement && <PlacementCard id={id} placement={detail.placement} titles={titles} act={act} onChange={load} />}
            {detail.app && detail.app.days.length > 0 && <AppTimeCard app={detail.app} />}
            <div>
              <p className="text-sm font-semibold text-heading">Testlar</p>
              {detail.exams.length ? (
                <ul className="mt-2 divide-y divide-line rounded-lg border border-line text-sm">
                  {detail.exams.map((row) => (
                    <li key={row.finishedAt} className="flex justify-between px-3 py-2">
                      <span>
                        {row.form}-variant · {new Date(row.finishedAt).toLocaleDateString("en-GB")}
                      </span>
                      <span className="font-semibold tabular-nums text-heading">
                        {row.score.point} <span className="font-normal text-ink-muted">({row.score.raw}/44)</span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-sm text-ink-muted">Hali test topshirilmagan.</p>
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-heading">Shaxsiy xabarlar</p>
              <p className="text-xs text-ink-muted">Faqat shu o&apos;quvchi ko&apos;radi: saytga kirganida sahifa tepasida chiqadi.</p>
              <form
                className="mt-2 flex flex-col gap-2"
                onSubmit={async (event) => {
                  event.preventDefault();
                  if (await act({ type: "sendMessage", studentId: id, text: message })) {
                    setMessage("");
                    load();
                  }
                }}
              >
                <textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  maxLength={1000}
                  rows={2}
                  className="field py-2 text-sm"
                  placeholder="masalan: 2.6-darsdagi xatolaringizni ko'rib chiqing"
                  aria-label="Xabar matni"
                  required
                />
                <button type="submit" className="btn-primary self-start">
                  <Send className="size-4" aria-hidden /> Yuborish
                </button>
              </form>
              {detail.messages.length > 0 && (
                <ul className="mt-3 space-y-2 text-sm">
                  {detail.messages.map((row) => (
                    <li key={row.id} className="flex items-start gap-2 rounded-lg border border-line p-2">
                      <div className="min-w-0 flex-1">
                        <p className="whitespace-pre-line text-ink">{row.text}</p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {ago(row.created_at)} · {row.read_at ? <span className="text-good">o&apos;qildi {ago(row.read_at)}</span> : "hali o'qilmagan"}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn h-7 px-1.5 text-bad"
                        aria-label="Xabarni o'chirish"
                        onClick={async () => {
                          if (await act({ type: "deleteMessage", id: row.id }, "Xabar o'chirilsinmi?")) load();
                        }}
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-heading">Darslar bo&apos;yicha</p>
              {detail.lessons.length ? (
                <ul className="mt-2 space-y-1 text-sm">
                  {[...detail.lessons]
                    .sort((a, b) => a.share - b.share)
                    .map((row) => (
                      <li key={row.code} className="flex items-center gap-2">
                        <span className="w-10 font-semibold tabular-nums text-brand">{row.code}</span>
                        <span className="min-w-0 flex-1 truncate">{titles[row.code]}</span>
                        <span className={`tabular-nums ${row.share < 0.5 ? "text-bad" : row.share < 0.75 ? "text-warn" : "text-good"}`}>
                          {row.correct}/{row.total}
                        </span>
                      </li>
                    ))}
                </ul>
              ) : (
                <p className="mt-1 text-sm text-ink-muted">Hali javob yo&apos;q.</p>
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Classes

function Classes({ data, titles, lessons, act }: { data: Data; titles: Record<string, string>; lessons: Option[]; act: Act }) {
  const [name, setName] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [copied, setCopied] = useState("");
  return (
    <div className="space-y-5">
      <form
        className="card flex flex-wrap items-end gap-2 p-4"
        onSubmit={async (event) => {
          event.preventDefault();
          if (await act({ type: "createClass", name })) setName("");
        }}
      >
        <label className="flex min-w-[14rem] flex-1 flex-col gap-1 text-sm">
          <span className="font-semibold text-heading">Yangi sinf nomi</span>
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="masalan 11-A yoki Kechki guruh" className="field h-10" required minLength={2} />
        </label>
        <button type="submit" className="btn-primary h-10">
          <Plus className="size-4" aria-hidden /> Sinf yaratish
        </button>
      </form>

      {data.classes.length === 0 && <p className="text-ink-muted">Hali sinf yo&apos;q. Sinf yarating va o&apos;quvchilarga uning kodini bering.</p>}

      {data.classes.map((klass) => (
        <section key={klass.id} className="card p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-serif text-xl text-heading">{klass.name}</h3>
            <span className="text-sm text-ink-muted">{klass.students.length} o&apos;quvchi</span>
            <div className="ml-auto flex flex-wrap items-center gap-1.5">
              <span className="rounded-md bg-surface-2 px-2 py-1 font-mono text-lg font-bold tracking-widest text-heading" title="Sinf kodi">
                {klass.code}
              </span>
              <button
                type="button"
                className="btn h-8 px-2 text-xs"
                onClick={async () => {
                  await navigator.clipboard.writeText(`${window.location.origin}/kirish — sinf kodi: ${klass.code}`).catch(() => undefined);
                  setCopied(klass.code);
                  window.setTimeout(() => setCopied(""), 1500);
                }}
              >
                <Copy className="size-3.5" aria-hidden /> {copied === klass.code ? "Nusxalandi" : "Nusxa"}
              </button>
              {klass.students.length > 0 && (
                <button type="button" className="btn h-8 px-2 text-xs" title="Jadvalni Excel uchun yuklab olish" onClick={() => downloadCsv(klass, titles)}>
                  <Download className="size-3.5" aria-hidden /> CSV
                </button>
              )}
              <button type="button" className="btn h-8 px-2 text-xs" title="Yangi kod" onClick={() => act({ type: "newCode", id: klass.id }, "Eski kod ishlamay qoladi. Yangi kod yaratilsinmi?")}>
                <RefreshCw className="size-3.5" aria-hidden />
              </button>
              <button
                type="button"
                className="btn h-8 px-2 text-xs"
                title="Nomini o'zgartirish"
                onClick={() => {
                  const next = window.prompt("Sinfning yangi nomi", klass.name);
                  if (next) void act({ type: "renameClass", id: klass.id, name: next });
                }}
              >
                <Pencil className="size-3.5" aria-hidden />
              </button>
              <button
                type="button"
                className="btn h-8 px-2 text-xs text-bad"
                title="Sinfni o'chirish"
                onClick={() => act({ type: "deleteClass", id: klass.id }, `«${klass.name}» sinfi, undagi barcha o'quvchilar va ularning natijalari o'chiriladi. Davom etilsinmi?`)}
              >
                <Trash2 className="size-3.5" aria-hidden />
              </button>
            </div>
          </div>

          <label className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold text-heading">Darslar ketma-ket ochilsin</span>
            <select value={klass.gate ?? ""} onChange={(event) => void act({ type: "setGate", id: klass.id, start: event.target.value })} className="field h-9 max-w-full">
              <option value="">Yo&apos;q, hammasi ochiq</option>
              {lessons.map((lesson) => (
                <option key={lesson.value} value={lesson.value}>
                  {lesson.label} dan boshlab
                </option>
              ))}
            </select>
          </label>

          {klass.students.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">
              Hali o&apos;quvchi yo&apos;q. O&apos;quvchilar <span className="font-semibold">/kirish</span> sahifasida shu kod, o&apos;z ismi va PIN bilan
              qo&apos;shiladi.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[44rem] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-ink-muted">
                    <th className="py-2 pr-2 font-semibold">O&apos;quvchi</th>
                    <th className="px-2 font-semibold">Faollik</th>
                    <th className="px-2 font-semibold">Bugun</th>
                    <th className="px-2 font-semibold">Seriya</th>
                    <th className="px-2 font-semibold">Bank</th>
                    <th className="px-2 font-semibold">SAT</th>
                    <th className="px-2 font-semibold">Test</th>
                    <th className="px-2 font-semibold">Zaif darslar</th>
                    <th className="pl-2" />
                  </tr>
                </thead>
                <tbody>
                  {klass.students.map((student) => {
                    const s = student.summary;
                    return (
                      <tr key={student.id} className="border-b border-line/60 align-top">
                        <td className="py-2 pr-2">
                          <button type="button" className="text-left font-semibold text-heading hover:underline" onClick={() => setOpen(student.id)}>
                            {student.name}
                          </button>
                          {!student.hasPin && <span className="ml-1 text-xs text-warn">PIN tiklangan</span>}
                          {student.placement && (
                            <span className="ml-1 rounded bg-say-bg px-1 text-xs font-semibold text-brand" title="Daraja aniqlash testi">
                              {student.placement.level}-daraja
                            </span>
                          )}
                          {student.step && (
                            <span className="block text-xs text-ink-muted">
                              Hozir {student.step.code}: {student.step.finished}/{student.step.total}
                              {student.step.read ? "" : ", o'qildi deb belgilanmagan"}
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-2 text-ink-muted">{ago(student.lastSeen)}</td>
                        <td className={`px-2 py-2 tabular-nums ${s.today >= s.goal ? "text-good" : ""}`}>
                          {s.today}/{s.goal}
                        </td>
                        <td className="px-2 py-2 tabular-nums">{s.streak}</td>
                        <td className="px-2 py-2 tabular-nums">{s.bankSolved}</td>
                        <td className="px-2 py-2 tabular-nums">
                          {s.satCorrect}/{s.satAnswered}
                        </td>
                        <td className="px-2 py-2 tabular-nums">{s.lastScore ?? "—"}</td>
                        <td className="px-2 py-2">
                          <span className="flex flex-wrap gap-1">
                            {s.weak.slice(0, 3).map((row) => (
                              <span key={row.code} className="rounded bg-bad-bg px-1.5 text-xs text-bad" title={titles[row.code]}>
                                {row.code} · {percent(row.share)}
                              </span>
                            ))}
                          </span>
                        </td>
                        <td className="py-2 pl-2 whitespace-nowrap">
                          <button type="button" className="btn h-7 px-1.5" title="Batafsil" onClick={() => setOpen(student.id)}>
                            <UserRound className="size-3.5" aria-hidden />
                          </button>{" "}
                          <button
                            type="button"
                            className="btn h-7 px-1.5"
                            title="PIN'ni tiklash"
                            onClick={() => act({ type: "resetPin", studentId: student.id }, `${student.name}ning PIN'i tiklansinmi? Keyingi kirishda u yangi PIN tanlaydi.`)}
                          >
                            <KeyRound className="size-3.5" aria-hidden />
                          </button>{" "}
                          <button
                            type="button"
                            className="btn h-7 px-1.5 text-bad"
                            title="O'chirish"
                            onClick={() => act({ type: "deleteStudent", studentId: student.id }, `${student.name} va uning barcha natijalari o'chirilsinmi?`)}
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ))}
      {open !== null && <StudentDrawer id={open} titles={titles} act={act} onClose={() => setOpen(null)} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Weekly report

const NUDGE = "Assalomu alaykum! Bu hafta mashq qilmadingiz. Bugun kamida 10 ta savol yechib ko'ring, imtihongacha har kun muhim.";

function ClassReportCard({ klass, titles, act }: { klass: ClassView; titles: Record<string, string>; act: Act }) {
  const today = dayKey(Date.now());
  const report = useMemo(() => classReport(klass, today), [klass, today]);
  const [copied, setCopied] = useState(false);
  const testsThisWeek = report.rows.reduce((total, row) => total + row.tests.length, 0);
  const change = report.thisWeek - report.lastWeek;
  const inactiveIds = report.rows.filter((row) => row.thisWeek === 0).map((row) => row.id);
  return (
    <section className="card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-serif text-xl text-heading">{klass.name}</h3>
        <span className="text-sm text-ink-muted">
          {longDay(report.from)} – {longDay(report.to)}
        </span>
        <div className="ml-auto flex flex-wrap gap-1.5">
          <button
            type="button"
            className="btn h-8 px-2 text-xs"
            title="Ota-onalar guruhiga yuborish uchun"
            onClick={async () => {
              await navigator.clipboard.writeText(reportText(klass, report)).catch(() => undefined);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            }}
          >
            <Copy className="size-3.5" aria-hidden /> {copied ? "Nusxalandi" : "Matnni nusxalash"}
          </button>
          <button type="button" className="btn h-8 px-2 text-xs" onClick={() => downloadCsv(klass, titles)}>
            <Download className="size-3.5" aria-hidden /> CSV
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-center text-sm sm:grid-cols-4">
        {[
          ["Faol o'quvchilar", `${report.active}/${report.rows.length}`],
          ["Yechilgan savollar", report.thisWeek],
          ["O'tgan haftaga nisbatan", change === 0 ? "0" : `${change > 0 ? "+" : "−"}${Math.abs(change)}`],
          ["Topshirilgan testlar", testsThisWeek],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-surface-2 p-2">
            <p className="font-serif text-2xl tabular-nums text-heading">{value}</p>
            <p className="text-xs text-ink-muted">{label}</p>
          </div>
        ))}
      </div>

      {report.rows.length > 0 && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-muted">
                <th className="py-2 pr-2 font-semibold">O&apos;quvchi</th>
                <th className="px-2 font-semibold">Bu hafta</th>
                <th className="px-2 font-semibold">O&apos;tgan hafta</th>
                <th className="px-2 font-semibold">Faol kunlar</th>
                <th className="px-2 font-semibold">Testlar</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((row) => (
                <tr key={row.id} className="border-b border-line/60">
                  <td className="py-2 pr-2 font-semibold text-heading">{row.name}</td>
                  <td className={`px-2 tabular-nums ${row.thisWeek === 0 ? "text-bad" : row.thisWeek >= row.lastWeek ? "text-good" : "text-warn"}`}>{row.thisWeek}</td>
                  <td className="px-2 tabular-nums text-ink-muted">{row.lastWeek}</td>
                  <td className="px-2">
                    <span className="sr-only">{row.activeDays} kun</span>
                    <span className="flex gap-0.5" aria-hidden>
                      {Array.from({ length: 7 }, (_, index) => (
                        <span key={index} className={`size-2.5 rounded-sm ${index < row.activeDays ? "bg-good" : "bg-hover"}`} />
                      ))}
                    </span>
                  </td>
                  <td className="px-2 tabular-nums">{row.tests.length ? row.tests.map((test) => test.point).join(", ") : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {report.overdue.length > 0 && (
        <div className="mt-4">
          <p className="text-sm font-semibold text-heading">Muddati o&apos;tgan topshiriqlar</p>
          <ul className="mt-1 space-y-1 text-sm">
            {report.overdue.map((row) => (
              <li key={row.id}>
                <span className="font-semibold">{row.title}</span> <span className="text-ink-muted">(muddat {longDay(row.due)})</span>:{" "}
                <span className="text-bad">{row.missing.join(", ")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {report.inactive.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg bg-bad-bg px-3 py-2 text-sm">
          <span className="flex-1 text-bad">
            Bu hafta mashq qilmagan: <span className="font-semibold">{report.inactive.join(", ")}</span>
          </span>
          <button
            type="button"
            className="btn h-8 px-2 text-xs"
            onClick={() => {
              const text = window.prompt(`${report.inactive.length} o'quvchiga shaxsiy eslatma`, NUDGE);
              if (text?.trim()) void act({ type: "sendMessage", studentIds: inactiveIds, text: text.trim() });
            }}
          >
            <Mail className="size-3.5" aria-hidden /> Eslatma yuborish
          </button>
        </div>
      )}
    </section>
  );
}

function Report({ data, titles, act }: { data: Data; titles: Record<string, string>; act: Act }) {
  if (data.classes.length === 0) return <p className="text-ink-muted">Hali sinf yo&apos;q.</p>;
  return (
    <div className="space-y-5">
      <p className="text-sm text-ink-muted">
        Oxirgi 7 kun bo&apos;yicha. &quot;Matnni nusxalash&quot; hisobotni Telegram yoki ota-onalar guruhiga qo&apos;yish uchun nusxalaydi; CSV fayl Excel va Google
        Sheets&apos;da ochiladi.
      </p>
      {data.classes.map((klass) => (
        <ClassReportCard key={klass.id} klass={klass} titles={titles} act={act} />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Assignments

/** "YYYY-MM-DD" in Tashkent, `days` from today. */
function dayFromNow(days: number): string {
  return dayKey(Date.now() + days * 86_400_000);
}

type Kind = "lesson" | "sat" | "test";
const KIND_LABEL: Record<Kind, string> = { lesson: "Dars savollari (bank)", sat: "SAT uslubidagi mavzu", test: "To'liq amaliy test" };

/** Classes × test variants: which variant is open for which class. One tap opens or closes it. */
function LockGrid({ data, forms, act }: { data: Data; forms: Option[]; act: Act }) {
  return (
    <section className="card overflow-x-auto p-4">
      <h3 className="font-semibold text-heading">Qaysi sinfga qaysi variant ochiq</h3>
      <p className="mt-1 text-sm text-ink-muted">🔒 ni bossangiz variant shu sinfga ochiladi (topshiriq bo&apos;lib qo&apos;shiladi), ✓ ni bossangiz yana yopiladi.</p>
      <table className="mt-3 w-full min-w-[28rem] text-sm">
        <thead>
          <tr className="text-left text-ink-muted">
            <th className="py-1 pr-2 font-semibold">Sinf</th>
            {forms.map((form) => (
              <th key={form.value} className="px-1 py-1 text-center font-semibold">
                {form.value}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.classes.map((klass) => (
            <tr key={klass.id} className="border-t border-line">
              <td className="py-1.5 pr-2 font-semibold text-heading">{klass.name}</td>
              {forms.map((form) => {
                const given = klass.assignments.filter((row) => row.kind === "test" && row.ref === form.value);
                const open = given.length > 0;
                return (
                  <td key={form.value} className="px-1 py-1 text-center">
                    <button
                      type="button"
                      aria-label={`${klass.name}: ${form.label} ${open ? "ochiq, yopish" : "yopiq, ochish"}`}
                      title={open ? "Ochiq — bosing, yopiladi" : "Yopiq — bosing, ochiladi"}
                      className={`h-8 w-11 rounded-md border text-xs font-semibold ${open ? "border-good bg-good-bg text-good" : "border-line text-ink-muted hover:bg-hover"}`}
                      onClick={async () => {
                        if (!open) {
                          await act({ type: "createAssignments", classIds: [klass.id], kind: "test", refs: [form.value] });
                          return;
                        }
                        if (!window.confirm(`${klass.name}: ${form.label} yopilsinmi? Topshiriq o'chadi, natijalar qoladi.`)) return;
                        for (const row of given) await act({ type: "deleteAssignment", id: row.id });
                      }}
                    >
                      {open ? "✓" : "🔒"}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Tasks({ data, options, act }: { data: Data; options: AdminOptions; act: Act }) {
  const [classIds, setClassIds] = useState<number[]>(() => (data.classes[0] ? [data.classes[0].id] : []));
  const [kind, setKind] = useState<Kind>("lesson");
  const choices = kind === "lesson" ? options.lessons : kind === "sat" ? options.topics : options.forms;
  const [refs, setRefs] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState(10);
  const [due, setDue] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [editDue, setEditDue] = useState<{ id: number; due: string } | null>(null);
  const [filter, setFilter] = useState<"active" | "past" | "all">("active");
  const [done, setDone] = useState("");

  const known = data.classes.map((row) => row.id);
  const chosenClasses = classIds.filter((value) => known.includes(value));
  const shown = query ? choices.filter((row) => row.label.toLowerCase().includes(query.toLowerCase())) : choices;
  const [today] = useState(() => dayKey(Date.now()));

  if (!data.classes.length) return <p className="text-ink-muted">Avval «Sinflar» bo&apos;limida sinf yarating.</p>;

  const lockOn = data.testLock !== false;
  const holdOn = data.hold !== false;
  const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((row) => row !== value) : [...list, value]);
  return (
    <div className="space-y-5">
      <label className="card flex items-start gap-3 border-2 border-amber-500 p-4 text-sm">
        <input
          type="checkbox"
          className="mt-1 size-4"
          checked={holdOn}
          onChange={(event) =>
            void act(
              { type: "setHold", on: event.target.checked },
              event.target.checked ? undefined : "Testlar o'quvchilarga ochilsinmi? Topshiriqlar va pastdagi qoida bo'yicha testlar ochiladi.",
            )
          }
        />
        <span>
          <span className="font-semibold text-heading">⛔ Hamma test va topshiriqlar yopiq (o&apos;quvchilarga hech narsa ochilmaydi)</span>
          <span className="mt-1 block text-ink-muted">
            {holdOn
              ? "Yoqilgan. Hech bir o'quvchi to'liq testni, mini-testni, diagnostika va daraja testini, mashq rejimini, takrorlashni va mashq varag'ini ocha olmaydi, topshiriqlar ro'yxati ham ko'rinmaydi (saytda ham, ilovada ham). O'quvchiga «Test ishlamoqchi bo'lsangiz, sizga faqat o'qituvchi ruxsat bersagina ochiladi» yozuvi chiqadi. Darslar sinfga kirgan o'quvchiga ochiq. Ochish uchun belgini olib tashlang."
              : "O'chirilgan. Testlar pastdagi qoida bo'yicha ochiq."}
          </span>
        </span>
      </label>
      <label className={`card flex items-start gap-3 p-4 text-sm ${holdOn ? "opacity-60" : ""}`}>
        <input
          type="checkbox"
          className="mt-1 size-4"
          checked={lockOn}
          onChange={(event) =>
            void act(
              { type: "setTestLock", on: event.target.checked },
              event.target.checked ? undefined : "Qulf o'chirilsinmi? Hamma o'quvchi va saytga kirgan har kim istalgan to'liq testni ishlay oladi.",
            )
          }
        />
        <span>
          <span className="font-semibold text-heading">To&apos;liq amaliy testlar faqat topshiriq bilan ochiladi</span>
          <span className="mt-1 block text-ink-muted">
            {lockOn
              ? "Yoqilgan. O'quvchi to'liq testni faqat siz uning sinfiga shu variantni «To'liq amaliy test» topshirig'i qilib bergandan keyin ishlaydi (saytda ham, ilovada ham). Topshiriqni o'chirsangiz, variant yana yopiladi. Dars savollari, SAT mavzulari va mini-test ochiq qoladi."
              : "O'chirilgan. Istalgan to'liq testni hamma ishlay oladi."}
          </span>
        </span>
      </label>
      {lockOn && <LockGrid data={data} forms={options.forms} act={act} />}

      <form
        className="card space-y-4 p-4"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!chosenClasses.length || !refs.length) return;
          const ok = await act({ type: "createAssignments", classIds: chosenClasses, kind, refs, target, due });
          if (ok) {
            setDone(`${chosenClasses.length} ta sinfga ${refs.length} ta topshiriq berildi. O'quvchilar saytda va ilovada ko'radi.`);
            setRefs([]);
            setDue("");
          }
        }}
      >
        <h3 className="font-semibold text-heading">Yangi topshiriq</h3>
        <fieldset>
          <legend className="text-sm font-semibold text-heading">Sinflar</legend>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {data.classes.length > 1 && (
              <button
                type="button"
                className={`rounded-full border px-3 py-1 text-sm ${chosenClasses.length === data.classes.length ? "border-selected bg-selected text-on-selected" : "border-line"}`}
                onClick={() => setClassIds(chosenClasses.length === data.classes.length ? [] : known)}
              >
                Hammasi
              </button>
            )}
            {data.classes.map((row) => (
              <label key={row.id} className={`cursor-pointer rounded-full border px-3 py-1 text-sm ${chosenClasses.includes(row.id) ? "border-selected bg-selected text-on-selected" : "border-line"}`}>
                <input type="checkbox" className="sr-only" checked={chosenClasses.includes(row.id)} onChange={() => setClassIds(toggle(chosenClasses, row.id))} />
                {row.name}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-semibold text-heading">Turi</span>
            <select
              value={kind}
              onChange={(event) => {
                setKind(event.target.value as Kind);
                setRefs([]);
                setQuery("");
              }}
              className="field h-10"
            >
              {(Object.keys(KIND_LABEL) as Kind[]).map((value) => (
                <option key={value} value={value}>
                  {KIND_LABEL[value]}
                </option>
              ))}
            </select>
          </label>
          {choices.length > 8 && (
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-semibold text-heading">Qidirish</span>
              <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={kind === "lesson" ? "Dars raqami yoki nomi" : "Mavzu nomi"} className="field h-10" />
            </label>
          )}
        </div>
        <fieldset>
          <legend className="text-sm font-semibold text-heading">
            {kind === "lesson" ? "Darslar" : kind === "sat" ? "Mavzular" : "Variantlar"}
            {refs.length > 0 && <span className="ml-1 font-normal text-ink-muted">· {refs.length} ta tanlandi</span>}
          </legend>
          <div className={`mt-1 grid gap-1 ${kind === "test" ? "grid-cols-3 sm:grid-cols-6" : "max-h-64 overflow-y-auto rounded-lg border border-line p-2 sm:grid-cols-2"}`}>
            {shown.map((row) => (
              <label key={row.value} className="flex cursor-pointer items-start gap-2 rounded-md px-1.5 py-1 text-sm hover:bg-hover">
                <input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={refs.includes(row.value)} onChange={() => setRefs(toggle(refs, row.value))} />
                <span>{row.label}</span>
              </label>
            ))}
            {!shown.length && <p className="text-sm text-ink-muted">Mos narsa topilmadi.</p>}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-end gap-3">
          {kind !== "test" && (
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-semibold text-heading">Nechta to&apos;g&apos;ri javob</span>
              <input type="number" min={1} max={kind === "sat" ? 18 : 100} value={target} onChange={(event) => setTarget(Number(event.target.value))} className="field h-10 w-28" />
            </label>
          )}
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-semibold text-heading">Muddat (ixtiyoriy)</span>
            <input type="date" value={due} min={today} onChange={(event) => setDue(event.target.value)} className="field h-10" />
          </label>
          <div className="flex flex-wrap gap-1">
            {[
              ["Ertaga", 1],
              ["3 kun", 3],
              ["1 hafta", 7],
            ].map(([label, days]) => (
              <button key={label} type="button" className="btn h-10 px-2 text-xs" onClick={() => setDue(dayFromNow(days as number))}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn-primary" disabled={!chosenClasses.length || !refs.length}>
            <Plus className="size-4" aria-hidden /> Topshiriq berish
            {chosenClasses.length > 0 && refs.length > 0 && ` (${chosenClasses.length} sinf × ${refs.length})`}
          </button>
          {done && (
            <p role="status" className="text-sm text-good">
              {done}
            </p>
          )}
        </div>
      </form>

      <div className="flex flex-wrap gap-1" role="group" aria-label="Topshiriqlar filtri">
        {(
          [
            ["active", "Faol"],
            ["past", "Muddati o'tgan"],
            ["all", "Hammasi"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className={`rounded-full border px-3 py-1 text-sm ${filter === value ? "border-selected bg-selected text-on-selected" : "border-line"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {data.classes.map((klass) => {
        const rows = klass.assignments.filter((row) => {
          const past = Boolean(row.due && row.due < today);
          return filter === "all" || (filter === "past" ? past : !past);
        });
        return (
          <section key={klass.id}>
            <h3 className="font-serif text-xl text-heading">{klass.name}</h3>
            {rows.length === 0 ? (
              <p className="mt-1 text-sm text-ink-muted">{klass.assignments.length ? "Bu ro'yxatda topshiriq yo'q." : "Topshiriq yo'q."}</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {rows.map((assignment) => {
                  const statuses = klass.students.map((student) => ({ student, status: assignment.statuses[student.id] }));
                  const left = statuses.filter((row) => !row.status?.complete).map((row) => row.student);
                  const doneCount = statuses.length - left.length;
                  const expanded = open === assignment.id;
                  const past = Boolean(assignment.due && assignment.due < today);
                  const remind = `📌 «${assignment.title}» topshirig'ini hali bajarmadingiz${assignment.due ? ` (muddat ${shortDay(assignment.due)})` : ""}. Iltimos, bajarib qo'ying!`;
                  return (
                    <li key={assignment.id} className="card p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setOpen(expanded ? null : assignment.id)} aria-expanded={expanded}>
                          <span className="block font-semibold text-heading">{assignment.title}</span>
                          <span className="text-xs text-ink-muted">
                            {assignment.kind === "test" ? "topshirish" : `${assignment.target} ta to'g'ri`}
                            {assignment.due && <span className={past ? "text-bad" : undefined}>{` · muddat ${shortDay(assignment.due)}${past ? " (o'tgan)" : ""}`}</span>} · {doneCount}/
                            {klass.students.length} bajardi
                          </span>
                        </button>
                        <span className="h-2 w-24 overflow-hidden rounded-full bg-hover">
                          <span className="block h-full rounded-full bg-good" style={{ width: `${klass.students.length ? (doneCount / klass.students.length) * 100 : 0}%` }} />
                        </span>
                        <Link href={assignmentHref(assignment)} className="btn h-8 px-2 text-xs">
                          Ochish
                        </Link>
                        <button type="button" className="btn h-8 px-2 text-bad" aria-label="O'chirish" onClick={() => act({ type: "deleteAssignment", id: assignment.id }, "Topshiriq o'chirilsinmi?")}>
                          <Trash2 className="size-3.5" aria-hidden />
                        </button>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {editDue?.id === assignment.id ? (
                          <form
                            className="flex flex-wrap items-center gap-1.5"
                            onSubmit={async (event) => {
                              event.preventDefault();
                              if (await act({ type: "updateAssignment", id: assignment.id, due: editDue.due })) setEditDue(null);
                            }}
                          >
                            <input type="date" value={editDue.due} onChange={(event) => setEditDue({ id: assignment.id, due: event.target.value })} className="field h-8" aria-label="Yangi muddat" />
                            <button type="submit" className="btn-primary h-8 px-2 text-xs">
                              Saqlash
                            </button>
                            <button type="button" className="btn h-8 px-2 text-xs" onClick={() => setEditDue(null)}>
                              Bekor
                            </button>
                          </form>
                        ) : (
                          <button type="button" className="btn h-8 px-2 text-xs" onClick={() => setEditDue({ id: assignment.id, due: assignment.due ?? dayFromNow(3) })}>
                            <Pencil className="size-3.5" aria-hidden /> Muddat
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn h-8 px-2 text-xs"
                          disabled={!left.length}
                          onClick={() =>
                            act({ type: "sendMessage", studentIds: left.map((student) => student.id), text: remind }, `Hali bajarmagan ${left.length} ta o'quvchiga eslatma yuborilsinmi? Ular uni saytda va ilovada ko'radi.\n\n${remind}`)
                          }
                        >
                          <Mail className="size-3.5" aria-hidden /> Bajarmaganlarga eslatma ({left.length})
                        </button>
                        <button
                          type="button"
                          className="btn h-8 px-2 text-xs"
                          disabled={!left.length}
                          onClick={() => void navigator.clipboard?.writeText(`📌 ${assignment.title}\nHali bajarmaganlar:\n${left.map((student, index) => `${index + 1}. ${student.name}`).join("\n")}`)}
                        >
                          <Copy className="size-3.5" aria-hidden /> Ro&apos;yxatni nusxalash
                        </button>
                      </div>
                      {expanded && (
                        <ul className="mt-3 grid gap-1 border-t border-line pt-3 text-sm sm:grid-cols-2">
                          {statuses.map(({ student, status }) => (
                            <li key={student.id} className="flex justify-between gap-2">
                              <span className={status?.complete ? "text-good" : "text-ink"}>{student.name}</span>
                              <span className="tabular-nums text-ink-muted">
                                {assignment.kind === "test" ? (status?.score ?? "—") : `${status?.done ?? 0}/${status?.target ?? assignment.target}`}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Announcements

function Notes({ data, act }: { data: Data; act: Act }) {
  const [message, setMessage] = useState("");
  const [target, setTarget] = useState("all");
  const className = useMemo(() => Object.fromEntries(data.classes.map((row) => [row.id, row.name])), [data.classes]);
  return (
    <div className="space-y-5">
      <AppPushForm data={data} act={act} />
      <form
        className="card space-y-3 p-4"
        onSubmit={async (event) => {
          event.preventDefault();
          if (await act({ type: "createAnnouncement", text: message, classId: target === "all" ? null : Number(target) })) setMessage("");
        }}
      >
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold text-heading">E&apos;lon matni</span>
          <textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={500} rows={3} className="field py-2" required />
        </label>
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-semibold text-heading">Kimga</span>
            <select value={target} onChange={(event) => setTarget(event.target.value)} className="field h-10">
              <option value="all">Hammaga (saytning barcha sahifalarida)</option>
              {data.classes.map((row) => (
                <option key={row.id} value={row.id}>
                  Faqat {row.name}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn-primary h-10">
            <Megaphone className="size-4" aria-hidden /> E&apos;lon qilish
          </button>
        </div>
      </form>
      {data.announcements.length === 0 ? (
        <p className="text-ink-muted">E&apos;lon yo&apos;q.</p>
      ) : (
        <ul className="space-y-2">
          {data.announcements.map((note) => (
            <li key={note.id} className="card flex items-start gap-3 p-3">
              <div className="min-w-0 flex-1">
                <p className="whitespace-pre-line text-ink">{note.text}</p>
                <p className="mt-1 text-xs text-ink-muted">
                  {note.class_id === null ? "Hammaga" : (className[note.class_id] ?? "sinf")} · {ago(note.created_at)}
                </p>
              </div>
              <button type="button" className="btn h-8 px-2 text-bad" aria-label="O'chirish" onClick={() => act({ type: "deleteAnnouncement", id: note.id }, "E'lon o'chirilsinmi?")}>
                <Trash2 className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** A phone notification for every student with the Android app (it checks about every 15 minutes). */
function AppPushForm({ data, act }: { data: Data; act: Act }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("");
  const pushes = data.pushes ?? [];
  return (
    <section className="card space-y-3 p-4">
      <div>
        <h3 className="flex items-center gap-2 font-semibold text-heading">
          <Smartphone className="size-4" aria-hidden /> Ilovaga bildirishnoma
        </h3>
        <p className="mt-1 text-sm text-ink-muted">
          Android ilovasi (1.1 va undan yangi) o&apos;rnatilgan hamma o&apos;quvchilarning telefoniga chiqadi, odatda 15 daqiqa ichida. Bosilsa, ilova ochiladi.
        </p>
      </div>
      <form
        className="space-y-3"
        onSubmit={async (event) => {
          event.preventDefault();
          if (await act({ type: "sendPush", title, body, link }, "Bildirishnoma ilovasi bor hamma o'quvchilarning telefoniga yuborilsinmi?")) {
            setBody("");
            setLink("");
          }
        }}
      >
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold text-heading">Sarlavha</span>
          <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={60} placeholder="SAT Math" className="field h-10" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold text-heading">Matn</span>
          <textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={300} rows={2} className="field py-2" required />
        </label>
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-semibold text-heading">Havola (ixtiyoriy)</span>
            <input value={link} onChange={(event) => setLink(event.target.value)} maxLength={200} placeholder="/mashq" className="field h-10" />
          </label>
          <button type="submit" className="btn-primary h-10">
            <Send className="size-4" aria-hidden /> Yuborish
          </button>
        </div>
      </form>
      {pushes.length > 0 && (
        <ul className="space-y-2">
          {pushes.map((row) => (
            <li key={row.id} className="flex items-start gap-3 rounded-lg border border-line p-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-heading">{row.title}</p>
                <p className="whitespace-pre-line text-ink">{row.body}</p>
                <p className="mt-1 text-xs text-ink-muted">
                  {ago(row.created_at)}
                  {row.link ? ` · ${row.link}` : ""}
                </p>
              </div>
              <button type="button" className="btn h-8 px-2 text-bad" aria-label="O'chirish" onClick={() => act({ type: "deletePush", id: row.id }, "Bu bildirishnoma ro'yxatdan o'chirilsinmi? Telefonga chiqib bo'lganlari qoladi.")}>
                <Trash2 className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Question reports ("Xato bormi?")

function Errors({ data, act }: { data: Data; act: Act }) {
  const [showResolved, setShowResolved] = useState(false);
  const open = data.reports.filter((row) => row.resolved_at === null);
  const rows = showResolved ? data.reports : open;
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-muted">
        O&apos;quvchilar savol ostidagi &quot;Xato bormi?&quot; tugmasi bilan yuborgan xabarlar. Savolni tekshiring; xato bo&apos;lsa, uni kontentda tuzatish
        kerak (dasturchiga yoki men orqali), so&apos;ng &quot;Hal qilindi&quot; ni bosing.
      </p>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={showResolved} onChange={(event) => setShowResolved(event.target.checked)} /> Hal qilinganlarni ham ko&apos;rsatish
      </label>
      {rows.length === 0 ? (
        <p className="text-ink-muted">{open.length === 0 ? "Ochiq xabar yo'q." : "Xabar yo'q."}</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((row) => (
            <li key={row.id} className={`card p-3 ${row.resolved_at ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-heading">
                    {row.target ? (
                      <Link href={row.target.href} target="_blank" className="hover:underline">
                        {row.target.title}
                      </Link>
                    ) : (
                      `${row.kind}: ${row.ref} (savol topilmadi)`
                    )}
                  </p>
                  {row.target && <p className="mt-1 text-sm text-ink-muted">{row.target.promptUz}</p>}
                  <p className="mt-2 whitespace-pre-line rounded-lg bg-surface-2 px-3 py-2 text-sm text-ink">{row.text}</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {row.student ? `${row.student}${row.class_name ? ` (${row.class_name})` : ""}` : "Kirmagan foydalanuvchi"} · {ago(row.created_at)}
                    {row.resolved_at && ` · hal qilindi ${ago(row.resolved_at)}`}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {!row.resolved_at && (
                    <button type="button" className="btn h-8 px-2 text-xs" onClick={() => act({ type: "resolveReport", id: row.id })}>
                      <CheckCircle2 className="size-3.5" aria-hidden /> Hal qilindi
                    </button>
                  )}
                  <button type="button" className="btn h-8 px-2 text-bad" aria-label="O'chirish" onClick={() => act({ type: "deleteReport", id: row.id }, "Xabar o'chirilsinmi?")}>
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Settings

function SettingsTab({ onSignedOut }: { onSignedOut: () => void }) {
  const [password, setPassword] = useState("");
  const [next, setNext] = useState("");
  const [message, setMessage] = useState("");
  return (
    <div className="space-y-5">
      <form
        className="card max-w-md space-y-3 p-4"
        onSubmit={async (event) => {
          event.preventDefault();
          if (next.length < 8) return setMessage("Yangi parol kamida 8 belgi bo'lsin.");
          const result = await call("/api/admin/session", { action: "password", password, next });
          setMessage(result.ok ? "Parol o'zgardi. Boshqa qurilmalardagi admin sessiyalari yopildi." : "Joriy parol noto'g'ri.");
          if (result.ok) {
            setPassword("");
            setNext("");
          }
        }}
      >
        <h3 className="font-serif text-xl text-heading">Parolni o&apos;zgartirish</h3>
        <input type="password" placeholder="Joriy parol" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" className="field h-10" required />
        <input type="password" placeholder="Yangi parol (kamida 8 belgi)" value={next} onChange={(event) => setNext(event.target.value)} autoComplete="new-password" className="field h-10" required />
        {message && <p className="text-sm text-ink-muted">{message}</p>}
        <button type="submit" className="btn-primary">
          Saqlash
        </button>
      </form>
      <button
        type="button"
        className="btn"
        onClick={async () => {
          await call("/api/admin/session", undefined, "DELETE");
          onSignedOut();
        }}
      >
        <LogOut className="size-4" aria-hidden /> Admin paneldan chiqish
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------

export function AdminPanel({ options }: { options: AdminOptions }) {
  const [session, setSession] = useState<Session | null>(null);
  const [data, setData] = useState<Data | null>(null);
  // The open section survives a reload: #hash first, then the last one used on this device.
  const [tab, setTabState] = useState<Tab>(() => {
    if (typeof window === "undefined") return "classes";
    const wanted = window.location.hash.slice(1) || (() => {
      try {
        return window.localStorage.getItem("sat-admin-tab") ?? "";
      } catch {
        return "";
      }
    })();
    return TABS.some((row) => row.id === wanted) ? (wanted as Tab) : "classes";
  });
  const setTab = useCallback((next: Tab) => {
    setTabState(next);
    try {
      window.localStorage.setItem("sat-admin-tab", next);
    } catch {
      /* private mode */
    }
    window.history.replaceState(null, "", `#${next}`);
  }, []);
  const [error, setError] = useState("");

  const loadSession = useCallback(async () => {
    const result = await call<Session>("/api/admin/session");
    setSession(result.ok ? result.data : { database: false, setup: false, signedIn: false });
  }, []);

  const loadData = useCallback(async () => {
    const result = await call<Data>(`/api/admin/data?today=${dayKey(Date.now())}`);
    if (result.status === 401) return loadSession();
    if (result.ok) setData(result.data);
    else setError("Ma'lumotlarni yuklab bo'lmadi.");
  }, [loadSession]);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);
  useEffect(() => {
    if (session?.signedIn) void loadData();
  }, [session?.signedIn, loadData]);

  const act = useCallback(
    async (body: Record<string, unknown>, confirmText?: string) => {
      if (confirmText && !window.confirm(confirmText)) return false;
      setError("");
      const result = await call("/api/admin/action", body);
      if (result.status === 401) {
        await loadSession();
        return false;
      }
      if (!result.ok) {
        const code = (result.data as { error?: string }).error;
        setError(code === "taken" ? "Bu sinfda shu ismli o'quvchi bor." : "Amalni bajarib bo'lmadi. Maydonlarni tekshiring.");
        return false;
      }
      await loadData();
      return true;
    },
    [loadData, loadSession],
  );

  if (!session) return <p className="mt-8 text-ink-muted">Yuklanmoqda…</p>;
  if (!session.database) {
    return (
      <div className="card mt-6 space-y-2 p-6 text-ink-muted">
        <p className="font-semibold text-heading">Ma&apos;lumotlar bazasi ulanmagan.</p>
        <p className="text-sm leading-relaxed">
          Admin panel Cloudflare D1 bazasida ishlaydi (Worker&apos;dagi <code>DB</code> bog&apos;lanishi). Baza birinchi deploy paytida avtomatik
          yaratiladi. Agar bu xabar deploydan keyin ham chiqsa, Cloudflare panelida Worker sozlamalarini tekshiring.
        </p>
      </div>
    );
  }
  if (!session.signedIn) return <Gate session={session} onDone={() => void loadSession()} />;

  return (
    <div className="mt-6">
      <nav className="flex flex-wrap gap-1 rounded-lg border border-line bg-surface p-1" aria-label="Admin bo'limlari">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-current={tab === id ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm ${tab === id ? "bg-selected font-semibold text-on-selected" : "text-ink hover:bg-hover"}`}
          >
            <Icon className="size-4" aria-hidden /> {label}
            {id === "errors" && data && data.reports.some((row) => row.resolved_at === null) && (
              <span className="rounded-full bg-bad px-1.5 text-xs font-bold text-white">{data.reports.filter((row) => row.resolved_at === null).length}</span>
            )}
          </button>
        ))}
        <button type="button" className="ml-auto inline-flex items-center gap-1 rounded-md px-2 text-sm text-ink-muted hover:bg-hover" onClick={() => void loadData()} title="Yangilash">
          <RefreshCw className="size-4" aria-hidden />
        </button>
      </nav>
      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-bad/40 bg-bad-bg px-3 py-2 text-sm text-bad">
          {error}
        </p>
      )}
      <div className="mt-5">
        {!data ? (
          <p className="text-ink-muted">Yuklanmoqda…</p>
        ) : tab === "stats" ? (
          <Stats data={data} titles={options.titles} />
        ) : tab === "classes" ? (
          <Classes data={data} titles={options.titles} lessons={options.lessons} act={act} />
        ) : tab === "lesson" ? (
          <ClassTab topics={options.topics} classes={data.classes.map((row) => ({ id: row.id, name: row.name }))} />
        ) : tab === "report" ? (
          <Report data={data} titles={options.titles} act={act} />
        ) : tab === "tasks" ? (
          <Tasks data={data} options={options} act={act} />
        ) : tab === "notes" ? (
          <Notes data={data} act={act} />
        ) : tab === "errors" ? (
          <Errors data={data} act={act} />
        ) : (
          <SettingsTab onSignedOut={() => void loadSession()} />
        )}
      </div>
    </div>
  );
}
