"use client";

import { inviteText } from "@/lib/invite";
import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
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

type Option = { value: string; label: string; labelEn?: string };
export type AdminOptions = { lessons: Option[]; topics: Option[]; forms: Option[]; titles: Record<string, string>; titlesEn?: Record<string, string> };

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

const TABS: { id: Tab; label: string; labelEn: string; icon: typeof School }[] = [
  { id: "stats", label: "Statistika", labelEn: "Statistics", icon: ChartColumn },
  { id: "classes", label: "Sinflar", labelEn: "Classes", icon: School },
  { id: "lesson", label: "Darsda", labelEn: "In class", icon: Zap },
  { id: "report", label: "Hisobot", labelEn: "Report", icon: FileText },
  { id: "tasks", label: "Topshiriqlar", labelEn: "Assignments", icon: ClipboardList },
  { id: "notes", label: "E'lonlar", labelEn: "Announcements", icon: Megaphone },
  { id: "errors", label: "Xatolar", labelEn: "Reports", icon: Flag },
  { id: "settings", label: "Sozlamalar", labelEn: "Settings", icon: Settings },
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

function ago(time: number | null, en: boolean): string {
  if (!time) return en ? "never" : "hech qachon";
  const minutes = Math.round((Date.now() - time) / 60_000);
  if (minutes < 2) return en ? "now" : "hozir";
  if (minutes < 60) return en ? `${minutes} min ago` : `${minutes} daqiqa oldin`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return en ? `${hours} h ago` : `${hours} soat oldin`;
  const days = Math.round(hours / 24);
  if (days >= 30) return new Date(time).toLocaleDateString("en-GB");
  return en ? `${days} d ago` : `${days} kun oldin`;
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
  const en = useEn();
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [teacherPin, setTeacherPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const setup = !session.setup;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (setup && password !== again) return setError((en ? "The passwords do not match." : "Parollar bir xil emas."));
    if (setup && password.length < 8) return setError((en ? "The password needs at least 8 characters." : "Parol kamida 8 belgidan iborat bo'lsin."));
    setBusy(true);
    const result = await call("/api/admin/session", { action: setup ? "setup" : "login", password, teacherPin });
    setBusy(false);
    if (result.ok) return onDone();
    const { error: code, minutes } = result.data as { error?: string; minutes?: number };
    setError(
      code === "locked"
        ? (en ? `Too many wrong tries. Try again in ${minutes ?? 15} minutes.` : `Juda ko'p noto'g'ri urinish. ${minutes ?? 15} daqiqadan keyin qayta urinib ko'ring.`)
        : code === "wrong"
        ? (en ? "Wrong password." : "Parol noto'g'ri.")
        : code === "teacher-pin"
          ? (en ? "Wrong teacher PIN." : "O'qituvchi PIN'i noto'g'ri.")
          : code === "already-set"
            ? (en ? "The admin password is already set. Reload the page." : "Admin paroli allaqachon o'rnatilgan. Sahifani yangilang.")
            : (en ? "Something went wrong. Try again." : "Xatolik. Qayta urinib ko'ring."),
    );
  }

  return (
    <form onSubmit={submit} className="card mt-6 max-w-md space-y-4 p-5">
      <h2 className="font-serif text-2xl text-heading">{setup ? <T uz={"Admin parolini o'rnating"} en={"Set the admin password"} /> : <T uz={"Admin sifatida kirish"} en={"Sign in as admin"} />}</h2>
      {setup && (
        <p className="text-sm leading-relaxed text-ink-muted">
          <T uz={"Bu birinchi kirish. Tanlagan parolingiz bilan keyin faqat siz kirasiz. Uni xavfsiz joyda saqlang: tiklash uchun Cloudflare panelida bazadagi admin yozuvini o'chirish kerak bo'ladi."} en={"This is the first sign-in. Afterwards only you can get in with the password you choose. Keep it somewhere safe: to reset it you have to delete the admin record in the database from the Cloudflare panel."} />
        </p>
      )}
      {setup && session.needsTeacherPin && (
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold text-heading"><T uz={"O'qituvchi PIN'i (saytda o'rnatilgan)"} en={"Teacher PIN (set on the site)"} /></span>
          <input type="password" value={teacherPin} onChange={(event) => setTeacherPin(event.target.value)} className="field h-11" required />
        </label>
      )}
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-semibold text-heading"><T uz={"Parol"} en={"Password"} /></span>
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
          <span className="font-semibold text-heading"><T uz={"Parolni takrorlang"} en={"Repeat the password"} /></span>
          <input type="password" value={again} onChange={(event) => setAgain(event.target.value)} autoComplete="new-password" className="field h-11" required />
        </label>
      )}
      {error && (
        <p role="alert" className="text-sm text-bad">
          {error}
        </p>
      )}
      <button type="submit" className="btn-primary w-full" disabled={busy}>
        {busy ? "…" : setup ? <T uz={"Parolni saqlash va kirish"} en={"Save password and sign in"} /> : <T uz={"Kirish"} en={"Sign in"} />}
      </button>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Statistics

function Stats({ data, titles }: { data: Data; titles: Record<string, string> }) {
  const en = useEn();
  const tiles = [
    [(en ? "Classes" : "Sinflar"), data.stats.classes],
    [(en ? "Students" : "O'quvchilar"), data.stats.students],
    [(en ? "Active this week" : "Shu hafta faol"), data.stats.activeWeek],
    [(en ? "Tests taken" : "Topshirilgan testlar"), data.stats.tests],
    [(en ? "Average test score" : "O'rtacha test balli"), data.stats.averageScore ?? "—"],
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
        <h3 className="font-serif text-xl text-heading"><T uz={"Eng qiyin darslar"} en={"Hardest lessons"} /></h3>
        <p className="text-sm text-ink-muted"><T uz={"Barcha o'quvchilar javoblari bo'yicha, kamida 5 ta javob bor darslar."} en={"From all students' answers, lessons with at least 5 answers."} /></p>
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
          <p className="mt-3 text-sm text-ink-muted"><T uz={"Hali yetarli javob yo'q."} en={"Not enough answers yet."} /></p>
        )}
      </section>
      <section className="card p-5">
        <h3 className="font-serif text-xl text-heading"><T uz={"Bugun eng faollar"} en={"Most active today"} /></h3>
        {topToday.length ? (
          <ol className="mt-3 space-y-1 text-sm">
            {topToday.map((row) => (
              <li key={row.id} className="flex justify-between">
                <span>
                  {row.name} <span className="text-ink-muted">· {row.className}</span>
                </span>
                <span className="tabular-nums text-heading">{row.summary.today}{" "}<T uz={"ta savol"} en={"questions"} /></span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-sm text-ink-muted"><T uz={"Bugun hali hech kim savol yechmagan."} en={"Nobody has solved a question today."} /></p>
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
  const en = useEn();
  const latest = placement.latest;
  const allow = async (value: boolean) => {
    if (await act({ type: "allowPlacementRetake", studentId: id, allow: value })) onChange();
  };
  return (
    <div>
      <p className="text-sm font-semibold text-heading"><T uz={"Daraja aniqlash testi"} en={"Level test"} /></p>
      {!latest ? (
        <p className="mt-1 text-sm text-ink-muted"><T uz={"Hali topshirmagan. Havola: /daraja (sinfga kirgan holda)."} en={"Not taken yet. Link: /daraja (signed in to a class)."} /></p>
      ) : (
        <div className="mt-2 space-y-3 rounded-lg border border-line p-3 text-sm">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-serif text-xl text-heading">
              {latest.outcome.level}<T uz={"-daraja ·"} en={"-level ·"} />{" "}{levelInfo(latest.outcome.level).uz}
            </p>
            <span className="text-xs text-ink-muted">{new Date(latest.at).toLocaleDateString("en-GB")}</span>
          </div>
          <LevelSteps level={latest.outcome.level} />
          <StageRows outcome={latest.outcome} />
          <p>
            <span className="text-ink-muted"><T uz={"Boshlash darsi:"} en={"Starting lesson:"} />{" "}</span>
            {latest.outcome.start ? (
              <Link href={`/dars/${latest.outcome.start}`} className="font-semibold text-brand hover:underline">
                {latest.outcome.start}. {titles[latest.outcome.start]}
              </Link>
            ) : (
              <T uz={"hamma bosqichdan o'tdi, to'liq testlar"} en={"passed every stage, full tests"} />
            )}
          </p>
          {latest.outcome.review.length > 0 && (
            <p>
              <span className="text-ink-muted"><T uz={"Takrorlash:"} en={"Review:"} />{" "}</span>
              {latest.outcome.review.join(", ")}
            </p>
          )}
          {placement.history.length > 1 && (
            <p className="text-xs text-ink-muted">
              <T uz={"Oldingi urinishlar:"} en={"Earlier attempts:"} />{" "}
              {placement.history
                .slice(1)
                .map((row) => (en ? `level ${row.level} (${new Date(row.at).toLocaleDateString("en-GB")})` : `${row.level}-daraja (${new Date(row.at).toLocaleDateString("en-GB")})`))
                .join(", ")}
            </p>
          )}
        </div>
      )}
      {latest &&
        (placement.retake ? (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-good"><T uz={"Qayta topshirishga ruxsat berilgan."} en={"A retake is allowed."} /></span>
            <button type="button" className="btn h-8" onClick={() => void allow(false)}>
              <T uz={"Bekor qilish"} en={"Cancel"} />
            </button>
          </div>
        ) : (
          <button type="button" className="btn mt-2 h-8" onClick={() => void allow(true)}>
            <RefreshCw className="size-3.5" aria-hidden />{" "}<T uz={"Qayta topshirishga ruxsat"} en={"Allow a retake"} />
          </button>
        ))}
    </div>
  );
}

const minutes = (sec: number) => (sec >= 3600 ? `${Math.floor(sec / 3600)} soat ${Math.round((sec % 3600) / 60)} daq` : `${Math.round(sec / 60)} daq`);

/** The last 14 days in the app, today last, as bars; green where the student met their minutes goal. */
function AppTimeCard({ app }: { app: NonNullable<Detail["app"]> }) {
  const en = useEn();
  const bySec = Object.fromEntries(app.days.map((row) => [row.day, row.sec]));
  const days = Array.from({ length: 14 }, (_, index) => {
    const key = new Date(Date.now() + 5 * 3_600_000 - (13 - index) * 86_400_000).toISOString().slice(0, 10);
    return { key, sec: bySec[key] ?? 0 };
  });
  const top = Math.max(60, app.goal * 60, ...days.map((row) => row.sec));
  return (
    <div>
      <p className="text-sm font-semibold text-heading"><T uz={"Ilovada o'qish vaqti"} en={"Study time in the app"} /></p>
      <p className="text-xs text-ink-muted"><T uz={"Faqat SAT Math ilovasi ochiq turgan vaqt. Telefonning boshqa ilovalari hisoblanmaydi."} en={"Only time with the SAT Math app open. Other apps on the phone are not counted."} /></p>
      <div className="mt-2 grid grid-cols-3 gap-2 text-center text-sm">
        {[
          [(en ? "Today" : "Bugun"), minutes(app.today)],
          [(en ? "This week" : "Bu hafta"), minutes(app.week)],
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
      {app.goal > 0 && <p className="mt-1 text-xs text-ink-muted"><T uz={"Kunlik maqsad:"} en={"Daily goal:"} />{" "}{app.goal}{" "}<T uz={"daqiqa"} en={"minutes"} /></p>}
    </div>
  );
}

function StudentDrawer({ id, titles, act, onClose }: { id: number; titles: Record<string, string>; act: Act; onClose: () => void }) {
  const en = useEn();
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
      <aside role="dialog" aria-label={(en ? "Student" : "O'quvchi")} className="h-full w-full max-w-xl overflow-y-auto bg-surface p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-serif text-2xl text-heading">{detail?.student.name ?? "…"}</p>
            {detail && (
              <p className="text-sm text-ink-muted">
                {detail.student.class_name}{" "}<T uz={"· oxirgi faollik"} en={"· last active"} />{" "}{ago(detail.student.last_seen, en)}
              </p>
            )}
          </div>
          <button type="button" className="btn size-9 px-0" onClick={onClose} aria-label={(en ? "Close" : "Yopish")}>
            <X className="size-4" aria-hidden />
          </button>
        </div>
        {!detail || !s ? (
          <p className="mt-6 text-ink-muted"><T uz={"Yuklanmoqda…"} en={"Loading…"} /></p>
        ) : (
          <div className="mt-5 space-y-6">
            <div className="grid grid-cols-3 gap-2 text-center text-sm">
              {[
                [(en ? "Today" : "Bugun"), `${s.today}/${s.goal}`],
                [(en ? "Streak" : "Seriya"), (en ? `${s.streak} days` : `${s.streak} kun`)],
                [(en ? "Review" : "Takrorlash"), s.reviewsDue],
                [(en ? "Practice solved" : "Bank yechilgan"), s.bankSolved],
                [(en ? "SAT correct" : "SAT to'g'ri"), `${s.satCorrect}/${s.satAnswered}`],
                [(en ? "Best test" : "Eng yaxshi test"), s.bestScore ?? "—"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg bg-surface-2 p-2">
                  <p className="font-serif text-xl tabular-nums text-heading">{value}</p>
                  <p className="text-xs text-ink-muted">{label}</p>
                </div>
              ))}
            </div>
            {(s.examDate || s.scoreTarget) && (
              <p className="text-sm text-ink-muted">
                {s.examDate && <><T uz={"SAT sanasi:"} en={"SAT date:"} />{" "}{s.examDate}</>}
                {s.examDate && s.scoreTarget && " · "}
                {s.scoreTarget && (
                  <>
                    <T uz={"Maqsad bali:"} en={"Target score:"} />{" "}{s.scoreTarget}
                    {s.bestScore !== null && (s.bestScore >= s.scoreTarget ? " (erishgan)" : <T uz={` (yana ${s.scoreTarget - s.bestScore} ball)`} en={` (${s.scoreTarget - s.bestScore} points to go)`} />)}
                  </>
                )}
              </p>
            )}
            <div>
              <p className="text-sm font-semibold text-heading"><T uz={"Oxirgi 14 kun"} en={"Last 14 days"} /></p>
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
              <p className="text-sm font-semibold text-heading"><T uz={"Testlar"} en={"Tests"} /></p>
              {detail.exams.length ? (
                <ul className="mt-2 divide-y divide-line rounded-lg border border-line text-sm">
                  {detail.exams.map((row) => (
                    <li key={row.finishedAt} className="flex justify-between px-3 py-2">
                      <span>
                        {row.form}<T uz={"-variant ·"} en={"-variant ·"} />{" "}{new Date(row.finishedAt).toLocaleDateString("en-GB")}
                      </span>
                      <span className="font-semibold tabular-nums text-heading">
                        {row.score.point} <span className="font-normal text-ink-muted">({row.score.raw}/44)</span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-sm text-ink-muted"><T uz={"Hali test topshirilmagan."} en={"No tests taken yet."} /></p>
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-heading"><T uz={"Shaxsiy xabarlar"} en={"Private messages"} /></p>
              <p className="text-xs text-ink-muted"><T uz={"Faqat shu o'quvchi ko'radi: saytga kirganida sahifa tepasida chiqadi."} en={"Only this student sees it: it shows at the top of the page when they open the site."} /></p>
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
                  placeholder={(en ? "for example: review your mistakes in lesson 2.6" : "masalan: 2.6-darsdagi xatolaringizni ko'rib chiqing")}
                  aria-label={(en ? "Message text" : "Xabar matni")}
                  required
                />
                <button type="submit" className="btn-primary self-start">
                  <Send className="size-4" aria-hidden />{" "}<T uz={"Yuborish"} en={"Send"} />
                </button>
              </form>
              {detail.messages.length > 0 && (
                <ul className="mt-3 space-y-2 text-sm">
                  {detail.messages.map((row) => (
                    <li key={row.id} className="flex items-start gap-2 rounded-lg border border-line p-2">
                      <div className="min-w-0 flex-1">
                        <p className="whitespace-pre-line text-ink">{row.text}</p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {ago(row.created_at, en)} · {row.read_at ? <span className="text-good"><T uz={"o'qildi"} en={"read"} />{" "}{ago(row.read_at, en)}</span> : <T uz={"hali o'qilmagan"} en={"not read yet"} />}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn h-7 px-1.5 text-bad"
                        aria-label={(en ? "Delete the message" : "Xabarni o'chirish")}
                        onClick={async () => {
                          if (await act({ type: "deleteMessage", id: row.id }, (en ? "Delete this message?" : "Xabar o'chirilsinmi?"))) load();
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
              <p className="text-sm font-semibold text-heading"><T uz={"Darslar bo'yicha"} en={"By lesson"} /></p>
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
                <p className="mt-1 text-sm text-ink-muted"><T uz={"Hali javob yo'q."} en={"No answers yet."} /></p>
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
  const en = useEn();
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
          <span className="font-semibold text-heading"><T uz={"Yangi sinf nomi"} en={"New class name"} /></span>
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder={(en ? "for example 11-A or Evening group" : "masalan 11-A yoki Kechki guruh")} className="field h-10" required minLength={2} />
        </label>
        <button type="submit" className="btn-primary h-10">
          <Plus className="size-4" aria-hidden />{" "}<T uz={"Sinf yaratish"} en={"Create class"} />
        </button>
      </form>

      {data.classes.length > 0 && data.hold !== false && (
        <p className="rounded-lg border border-line bg-surface-2 px-4 py-3 text-sm text-ink">
          <T
            uz="Hozir hamma test, mashq rejimi va topshiriqlar yopiq. O'quvchilar darslarni o'qiydi va dars oxiridagi savollarni yechadi. Ochish: «Topshiriqlar» bo'limidagi birinchi belgi."
            en="All tests, practice and assignments are closed now. Students can read lessons and solve the questions at the end of each. To open them, use the first switch in “Assignments”."
          />
        </p>
      )}

      {data.classes.length === 0 && <p className="text-ink-muted"><T uz={"Hali sinf yo'q. Sinf yarating va o'quvchilarga uning kodini bering."} en={"No classes yet. Create one and give students its code."} /></p>}

      {data.classes.map((klass) => (
        <section key={klass.id} className="card p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-serif text-xl text-heading">{klass.name}</h3>
            <span className="text-sm text-ink-muted">{klass.students.length}{" "}<T uz={"o'quvchi"} en={"students"} /></span>
            <div className="ml-auto flex flex-wrap items-center gap-1.5">
              <span className="rounded-md bg-surface-2 px-2 py-1 font-mono text-lg font-bold tracking-widest text-heading" title={(en ? "Class code" : "Sinf kodi")}>
                {klass.code}
              </span>
              <button
                type="button"
                className="btn h-8 px-2 text-xs"
                onClick={async () => {
                  await navigator.clipboard.writeText(inviteText(window.location.origin, klass, en)).catch(() => undefined);
                  setCopied(klass.code);
                  window.setTimeout(() => setCopied(""), 1500);
                }}
              >
                <Copy className="size-3.5" aria-hidden /> {copied === klass.code ? <T uz={"Nusxalandi"} en={"Copied"} /> : <T uz={"Taklif matni"} en={"Invitation"} />}
              </button>
              {klass.students.length > 0 && (
                <button type="button" className="btn h-8 px-2 text-xs" title={(en ? "Download the table for Excel" : "Jadvalni Excel uchun yuklab olish")} onClick={() => downloadCsv(klass, titles)}>
                  <Download className="size-3.5" aria-hidden />{" "}<T uz={"CSV"} en={"CSV"} />
                </button>
              )}
              <button type="button" className="btn h-8 px-2 text-xs" title={(en ? "New code" : "Yangi kod")} onClick={() => act({ type: "newCode", id: klass.id }, (en ? "The old code will stop working. Create a new one?" : "Eski kod ishlamay qoladi. Yangi kod yaratilsinmi?"))}>
                <RefreshCw className="size-3.5" aria-hidden />
              </button>
              <button
                type="button"
                className="btn h-8 px-2 text-xs"
                title={(en ? "Rename" : "Nomini o'zgartirish")}
                onClick={() => {
                  const next = window.prompt((en ? "New name of the class" : "Sinfning yangi nomi"), klass.name);
                  if (next) void act({ type: "renameClass", id: klass.id, name: next });
                }}
              >
                <Pencil className="size-3.5" aria-hidden />
              </button>
              <button
                type="button"
                className="btn h-8 px-2 text-xs text-bad"
                title={(en ? "Delete class" : "Sinfni o'chirish")}
                onClick={() => act({ type: "deleteClass", id: klass.id }, (en ? `Class “${klass.name}”, all its students and their results will be deleted. Continue?` : `«${klass.name}» sinfi, undagi barcha o'quvchilar va ularning natijalari o'chiriladi. Davom etilsinmi?`))}
              >
                <Trash2 className="size-3.5" aria-hidden />
              </button>
            </div>
          </div>

          <label className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold text-heading"><T uz={"Darslar ketma-ket ochilsin"} en={"Open lessons one by one"} /></span>
            <select value={klass.gate ?? ""} onChange={(event) => void act({ type: "setGate", id: klass.id, start: event.target.value })} className="field h-9 max-w-full">
              <option value="">{en ? "No, all open" : "Yo'q, hammasi ochiq"}</option>
              {lessons.map((lesson) => (
                <option key={lesson.value} value={lesson.value}>
                  {en ? `starting from ${lesson.label}` : `${lesson.label} dan boshlab`}
                </option>
              ))}
            </select>
          </label>

          {klass.students.length === 0 ? (
            <p className="mt-3 text-sm text-ink-muted">
              <T uz={"Hali o'quvchi yo'q. O'quvchilar"} en={"No students yet. Students"} />{" "}<span className="font-semibold"><T uz={"/kirish"} en={"/kirish"} /></span>{" "}<T uz={"sahifasida shu kod, o'z ismi va PIN bilan qo'shiladi."} en={"page and join with this code, their name and a PIN."} />
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[44rem] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-ink-muted">
                    <th className="py-2 pr-2 font-semibold"><T uz={"O'quvchi"} en={"Student"} /></th>
                    <th className="px-2 font-semibold"><T uz={"Faollik"} en={"Activity"} /></th>
                    <th className="px-2 font-semibold"><T uz={"Bugun"} en={"Today"} /></th>
                    <th className="px-2 font-semibold"><T uz={"Seriya"} en={"Streak"} /></th>
                    <th className="px-2 font-semibold"><T uz={"Bank"} en={"Practice"} /></th>
                    <th className="px-2 font-semibold"><T uz={"SAT"} en={"SAT"} /></th>
                    <th className="px-2 font-semibold"><T uz={"Test"} en={"Test"} /></th>
                    <th className="px-2 font-semibold"><T uz={"Zaif darslar"} en={"Weak lessons"} /></th>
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
                          {!student.hasPin && <span className="ml-1 text-xs text-warn"><T uz={"PIN tiklangan"} en={"PIN reset"} /></span>}
                          {student.placement && (
                            <span className="ml-1 rounded bg-say-bg px-1 text-xs font-semibold text-brand" title={(en ? "Level test" : "Daraja aniqlash testi")}>
                              {student.placement.level}<T uz={"-daraja"} en={"-level"} />
                            </span>
                          )}
                          {student.step && (
                            <span className="block text-xs text-ink-muted">
                              <T uz={"Hozir"} en={"Now"} />{" "}{student.step.code}: {student.step.finished}/{student.step.total}
                              {student.step.read ? "" : <T uz={", o'qildi deb belgilanmagan"} en={", not marked as read"} />}
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-2 text-ink-muted">{ago(student.lastSeen, en)}</td>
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
                          <button type="button" className="btn h-7 px-1.5" title={(en ? "Details" : "Batafsil")} onClick={() => setOpen(student.id)}>
                            <UserRound className="size-3.5" aria-hidden />
                          </button>{" "}
                          <button
                            type="button"
                            className="btn h-7 px-1.5"
                            title={(en ? "Reset PIN" : "PIN'ni tiklash")}
                            onClick={() => act({ type: "resetPin", studentId: student.id }, (en ? `Reset ${student.name}'s PIN? They choose a new one at the next sign-in.` : `${student.name}ning PIN'i tiklansinmi? Keyingi kirishda u yangi PIN tanlaydi.`))}
                          >
                            <KeyRound className="size-3.5" aria-hidden />
                          </button>{" "}
                          <button
                            type="button"
                            className="btn h-7 px-1.5 text-bad"
                            title={(en ? "Delete" : "O'chirish")}
                            onClick={() => act({ type: "deleteStudent", studentId: student.id }, (en ? `Delete ${student.name} and all their results?` : `${student.name} va uning barcha natijalari o'chirilsinmi?`))}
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

const NUDGE_EN = "Hello! You have not practised this week. Try at least 10 questions today: every day counts before the exam.";
const NUDGE = "Assalomu alaykum! Bu hafta mashq qilmadingiz. Bugun kamida 10 ta savol yechib ko'ring, imtihongacha har kun muhim.";

function ClassReportCard({ klass, titles, act }: { klass: ClassView; titles: Record<string, string>; act: Act }) {
  const en = useEn();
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
            title={(en ? "For posting to the parents' group" : "Ota-onalar guruhiga yuborish uchun")}
            onClick={async () => {
              await navigator.clipboard.writeText(reportText(klass, report)).catch(() => undefined);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            }}
          >
            <Copy className="size-3.5" aria-hidden /> {copied ? <T uz={"Nusxalandi"} en={"Copied"} /> : <T uz={"Matnni nusxalash"} en={"Copy text"} />}
          </button>
          <button type="button" className="btn h-8 px-2 text-xs" onClick={() => downloadCsv(klass, titles)}>
            <Download className="size-3.5" aria-hidden />{" "}<T uz={"CSV"} en={"CSV"} />
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-center text-sm sm:grid-cols-4">
        {[
          [(en ? "Active students" : "Faol o'quvchilar"), `${report.active}/${report.rows.length}`],
          [(en ? "Questions solved" : "Yechilgan savollar"), report.thisWeek],
          [(en ? "Compared with last week" : "O'tgan haftaga nisbatan"), change === 0 ? "0" : `${change > 0 ? "+" : "−"}${Math.abs(change)}`],
          [(en ? "Tests taken" : "Topshirilgan testlar"), testsThisWeek],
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
                <th className="py-2 pr-2 font-semibold"><T uz={"O'quvchi"} en={"Student"} /></th>
                <th className="px-2 font-semibold"><T uz={"Bu hafta"} en={"This week"} /></th>
                <th className="px-2 font-semibold"><T uz={"O'tgan hafta"} en={"Last week"} /></th>
                <th className="px-2 font-semibold"><T uz={"Faol kunlar"} en={"Active days"} /></th>
                <th className="px-2 font-semibold"><T uz={"Testlar"} en={"Tests"} /></th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((row) => (
                <tr key={row.id} className="border-b border-line/60">
                  <td className="py-2 pr-2 font-semibold text-heading">{row.name}</td>
                  <td className={`px-2 tabular-nums ${row.thisWeek === 0 ? "text-bad" : row.thisWeek >= row.lastWeek ? "text-good" : "text-warn"}`}>{row.thisWeek}</td>
                  <td className="px-2 tabular-nums text-ink-muted">{row.lastWeek}</td>
                  <td className="px-2">
                    <span className="sr-only">{row.activeDays}{" "}<T uz={"kun"} en={"days"} /></span>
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
          <p className="text-sm font-semibold text-heading"><T uz={"Muddati o'tgan topshiriqlar"} en={"Overdue assignments"} /></p>
          <ul className="mt-1 space-y-1 text-sm">
            {report.overdue.map((row) => (
              <li key={row.id}>
                <span className="font-semibold">{row.title}</span> <span className="text-ink-muted"><T uz={"(muddat"} en={"(due"} />{" "}{longDay(row.due)})</span>:{" "}
                <span className="text-bad">{row.missing.join(", ")}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {report.inactive.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg bg-bad-bg px-3 py-2 text-sm">
          <span className="flex-1 text-bad">
            <T uz={"Bu hafta mashq qilmagan:"} en={"Did not practise this week:"} />{" "}<span className="font-semibold">{report.inactive.join(", ")}</span>
          </span>
          <button
            type="button"
            className="btn h-8 px-2 text-xs"
            onClick={() => {
              const text = window.prompt((en ? `Personal reminder to ${report.inactive.length} students` : `${report.inactive.length} o'quvchiga shaxsiy eslatma`), en ? NUDGE_EN : NUDGE);
              if (text?.trim()) void act({ type: "sendMessage", studentIds: inactiveIds, text: text.trim() });
            }}
          >
            <Mail className="size-3.5" aria-hidden />{" "}<T uz={"Eslatma yuborish"} en={"Send reminder"} />
          </button>
        </div>
      )}
    </section>
  );
}

function Report({ data, titles, act }: { data: Data; titles: Record<string, string>; act: Act }) {
  if (data.classes.length === 0) return <p className="text-ink-muted"><T uz={"Hali sinf yo'q."} en={"No classes yet."} /></p>;
  return (
    <div className="space-y-5">
      <p className="text-sm text-ink-muted">
        <T uz={"Oxirgi 7 kun bo'yicha. \"Matnni nusxalash\" hisobotni Telegram yoki ota-onalar guruhiga qo'yish uchun nusxalaydi; CSV fayl Excel va Google Sheets'da ochiladi."} en={"For the last 7 days. “Copy text” copies the report for Telegram or a parents' group; the CSV file opens in Excel and Google Sheets."} />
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
const KIND_LABEL_EN: Record<Kind, string> = { lesson: "Lesson questions (bank)", sat: "SAT-style topic", test: "Full practice test" };
const KIND_LABEL: Record<Kind, string> = { lesson: "Dars savollari (bank)", sat: "SAT uslubidagi mavzu", test: "To'liq amaliy test" };

/** Classes × test variants: which variant is open for which class. One tap opens or closes it. */
function LockGrid({ data, forms, act }: { data: Data; forms: Option[]; act: Act }) {
  const en = useEn();
  return (
    <section className="card overflow-x-auto p-4">
      <h3 className="font-semibold text-heading"><T uz={"Qaysi sinfga qaysi variant ochiq"} en={"Which version is open to which class"} /></h3>
      <p className="mt-1 text-sm text-ink-muted"><T uz={"🔒 ni bossangiz variant shu sinfga ochiladi (topshiriq bo'lib qo'shiladi), ✓ ni bossangiz yana yopiladi."} en={"Press 🔒 to open a version to that class (it is added as an assignment); press ✓ to close it again."} /></p>
      <table className="mt-3 w-full min-w-[28rem] text-sm">
        <thead>
          <tr className="text-left text-ink-muted">
            <th className="py-1 pr-2 font-semibold"><T uz={"Sinf"} en={"Class"} /></th>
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
                      aria-label={`${klass.name}: ${form.label} ${open ? (en ? "open, close" : "ochiq, yopish") : (en ? "closed, open" : "yopiq, ochish")}`}
                      title={open ? (en ? "Open — press to close" : "Ochiq — bosing, yopiladi") : (en ? "Closed — press to open" : "Yopiq — bosing, ochiladi")}
                      className={`h-8 w-11 rounded-md border text-xs font-semibold ${open ? "border-good bg-good-bg text-good" : "border-line text-ink-muted hover:bg-hover"}`}
                      onClick={async () => {
                        if (!open) {
                          await act({ type: "createAssignments", classIds: [klass.id], kind: "test", refs: [form.value] });
                          return;
                        }
                        if (!window.confirm((en ? `${klass.name}: close ${form.label}? The assignment is deleted, results stay.` : `${klass.name}: ${form.label} yopilsinmi? Topshiriq o'chadi, natijalar qoladi.`))) return;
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
  const en = useEn();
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

  if (!data.classes.length) return <p className="text-ink-muted"><T uz={"Avval «Sinflar» bo'limida sinf yarating."} en={"First create a class in “Classes”."} /></p>;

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
              event.target.checked ? undefined : (en ? "Open tests to students? Tests open according to assignments and the rule below." : "Testlar o'quvchilarga ochilsinmi? Topshiriqlar va pastdagi qoida bo'yicha testlar ochiladi."),
            )
          }
        />
        <span>
          <span className="font-semibold text-heading"><T uz={"⛔ Hamma test va topshiriqlar yopiq (o'quvchilarga hech narsa ochilmaydi)"} en={"⛔ All tests and assignments are closed (nothing opens for students)"} /></span>
          <span className="mt-1 block text-ink-muted">
            {holdOn
              ? <T uz={"Yoqilgan. Hech bir o'quvchi to'liq testni, mini-testni, diagnostika va daraja testini, mashq rejimini, takrorlashni va mashq varag'ini ocha olmaydi, topshiriqlar ro'yxati ham ko'rinmaydi (saytda ham, ilovada ham). O'quvchiga «Test ishlamoqchi bo'lsangiz, sizga faqat o'qituvchi ruxsat bersagina ochiladi» yozuvi chiqadi. Darslar sinfga kirgan o'quvchiga ochiq. Ochish uchun belgini olib tashlang."} en={"On. No student can open a full test, mini test, diagnostic, level test, practice, review or worksheet, and the assignment list is hidden (on the site and in the app). The student sees a note that tests open only with the teacher's permission. Lessons stay open to students signed in to a class. Untick to open."} />
              : <T uz={"O'chirilgan. Testlar pastdagi qoida bo'yicha ochiq."} en={"Off. Tests are open according to the rule below."} />}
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
              event.target.checked ? undefined : (en ? "Turn off the lock? Every student and anyone signed in can take any full test." : "Qulf o'chirilsinmi? Hamma o'quvchi va saytga kirgan har kim istalgan to'liq testni ishlay oladi."),
            )
          }
        />
        <span>
          <span className="font-semibold text-heading"><T uz={"To'liq amaliy testlar faqat topshiriq bilan ochiladi"} en={"Full practice tests open only with an assignment"} /></span>
          <span className="mt-1 block text-ink-muted">
            {lockOn
              ? <T uz={"Yoqilgan. O'quvchi to'liq testni faqat siz uning sinfiga shu variantni «To'liq amaliy test» topshirig'i qilib bergandan keyin ishlaydi (saytda ham, ilovada ham). Topshiriqni o'chirsangiz, variant yana yopiladi. Dars savollari, SAT mavzulari va mini-test ochiq qoladi."} en={"On. A student takes a full test only after you assign that version to their class as a “Full practice test” (on the site and in the app). Delete the assignment and the version closes again. Lesson questions, SAT topics and the mini test stay open."} />
              : <T uz={"O'chirilgan. Istalgan to'liq testni hamma ishlay oladi."} en={"Off. Anyone can take any full test."} />}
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
            setDone((en ? `${refs.length} assignments given to ${chosenClasses.length} classes. Students see them on the site and in the app.` : `${chosenClasses.length} ta sinfga ${refs.length} ta topshiriq berildi. O'quvchilar saytda va ilovada ko'radi.`));
            setRefs([]);
            setDue("");
          }
        }}
      >
        <h3 className="font-semibold text-heading"><T uz={"Yangi topshiriq"} en={"New assignment"} /></h3>
        <fieldset>
          <legend className="text-sm font-semibold text-heading"><T uz={"Sinflar"} en={"Classes"} /></legend>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {data.classes.length > 1 && (
              <button
                type="button"
                className={`rounded-full border px-3 py-1 text-sm ${chosenClasses.length === data.classes.length ? "border-selected bg-selected text-on-selected" : "border-line"}`}
                onClick={() => setClassIds(chosenClasses.length === data.classes.length ? [] : known)}
              >
                <T uz={"Hammasi"} en={"All"} />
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
            <span className="font-semibold text-heading"><T uz={"Turi"} en={"Type"} /></span>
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
                  {en ? KIND_LABEL_EN[value] : KIND_LABEL[value]}
                </option>
              ))}
            </select>
          </label>
          {choices.length > 8 && (
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-semibold text-heading"><T uz={"Qidirish"} en={"Search"} /></span>
              <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={kind === "lesson" ? (en ? "Lesson number or name" : "Dars raqami yoki nomi") : (en ? "Topic name" : "Mavzu nomi")} className="field h-10" />
            </label>
          )}
        </div>
        <fieldset>
          <legend className="text-sm font-semibold text-heading">
            {kind === "lesson" ? <T uz={"Darslar"} en={"Lessons"} /> : kind === "sat" ? <T uz={"Mavzular"} en={"Topics"} /> : <T uz={"Variantlar"} en={"Versions"} />}
            {refs.length > 0 && <span className="ml-1 font-normal text-ink-muted">· {refs.length}{" "}<T uz={"ta tanlandi"} en={"selected"} /></span>}
          </legend>
          <div className={`mt-1 grid gap-1 ${kind === "test" ? "grid-cols-3 sm:grid-cols-6" : "max-h-64 overflow-y-auto rounded-lg border border-line p-2 sm:grid-cols-2"}`}>
            {shown.map((row) => (
              <label key={row.value} className="flex cursor-pointer items-start gap-2 rounded-md px-1.5 py-1 text-sm hover:bg-hover">
                <input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={refs.includes(row.value)} onChange={() => setRefs(toggle(refs, row.value))} />
                <span>{row.label}</span>
              </label>
            ))}
            {!shown.length && <p className="text-sm text-ink-muted"><T uz={"Mos narsa topilmadi."} en={"Nothing matches."} /></p>}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-end gap-3">
          {kind !== "test" && (
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-semibold text-heading"><T uz={"Nechta to'g'ri javob"} en={"Number of correct answers"} /></span>
              <input type="number" min={1} max={kind === "sat" ? 18 : 100} value={target} onChange={(event) => setTarget(Number(event.target.value))} className="field h-10 w-28" />
            </label>
          )}
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-semibold text-heading"><T uz={"Muddat (ixtiyoriy)"} en={"Due date (optional)"} /></span>
            <input type="date" value={due} min={today} onChange={(event) => setDue(event.target.value)} className="field h-10" />
          </label>
          <div className="flex flex-wrap gap-1">
            {[
              [(en ? "Tomorrow" : "Ertaga"), 1],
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
            <Plus className="size-4" aria-hidden />{" "}<T uz={"Topshiriq berish"} en={"Assign"} />
            {chosenClasses.length > 0 && refs.length > 0 && <T uz={` (${chosenClasses.length} sinf × ${refs.length})`} en={` (${chosenClasses.length} classes × ${refs.length})`} />}
          </button>
          {done && (
            <p role="status" className="text-sm text-good">
              {done}
            </p>
          )}
        </div>
      </form>

      <div className="flex flex-wrap gap-1" role="group" aria-label={(en ? "Assignment filter" : "Topshiriqlar filtri")}>
        {(
          [
            ["active", (en ? "Active" : "Faol")],
            ["past", (en ? "Overdue" : "Muddati o'tgan")],
            ["all", (en ? "All" : "Hammasi")],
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
              <p className="mt-1 text-sm text-ink-muted">{klass.assignments.length ? <T uz={"Bu ro'yxatda topshiriq yo'q."} en={"No assignments in this list."} /> : <T uz={"Topshiriq yo'q."} en={"No assignments."} />}</p>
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
                            {assignment.kind === "test" ? "topshirish" : <T uz={`${assignment.target} ta to'g'ri`} en={`${assignment.target} correct`} />}
                            {assignment.due && <span className={past ? "text-bad" : undefined}>{` · muddat ${shortDay(assignment.due)}${past ? " (o'tgan)" : ""}`}</span>} · {doneCount}/
                            {klass.students.length}{" "}<T uz={"bajardi"} en={"done"} />
                          </span>
                        </button>
                        <span className="h-2 w-24 overflow-hidden rounded-full bg-hover">
                          <span className="block h-full rounded-full bg-good" style={{ width: `${klass.students.length ? (doneCount / klass.students.length) * 100 : 0}%` }} />
                        </span>
                        <Link href={assignmentHref(assignment)} className="btn h-8 px-2 text-xs">
                          <T uz={"Ochish"} en={"Open"} />
                        </Link>
                        <button type="button" className="btn h-8 px-2 text-bad" aria-label={(en ? "Delete" : "O'chirish")} onClick={() => act({ type: "deleteAssignment", id: assignment.id }, (en ? "Delete this assignment?" : "Topshiriq o'chirilsinmi?"))}>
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
                            <input type="date" value={editDue.due} onChange={(event) => setEditDue({ id: assignment.id, due: event.target.value })} className="field h-8" aria-label={(en ? "New due date" : "Yangi muddat")} />
                            <button type="submit" className="btn-primary h-8 px-2 text-xs">
                              <T uz={"Saqlash"} en={"Save"} />
                            </button>
                            <button type="button" className="btn h-8 px-2 text-xs" onClick={() => setEditDue(null)}>
                              <T uz={"Bekor"} en={"Cancel"} />
                            </button>
                          </form>
                        ) : (
                          <button type="button" className="btn h-8 px-2 text-xs" onClick={() => setEditDue({ id: assignment.id, due: assignment.due ?? dayFromNow(3) })}>
                            <Pencil className="size-3.5" aria-hidden />{" "}<T uz={"Muddat"} en={"Due date"} />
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
                          <Mail className="size-3.5" aria-hidden />{" "}<T uz={"Bajarmaganlarga eslatma ("} en={"Reminder to those not done ("} />{left.length})
                        </button>
                        <button
                          type="button"
                          className="btn h-8 px-2 text-xs"
                          disabled={!left.length}
                          onClick={() => void navigator.clipboard?.writeText(`📌 ${assignment.title}\nHali bajarmaganlar:\n${left.map((student, index) => `${index + 1}. ${student.name}`).join("\n")}`)}
                        >
                          <Copy className="size-3.5" aria-hidden />{" "}<T uz={"Ro'yxatni nusxalash"} en={"Copy the list"} />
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
  const en = useEn();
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
          <span className="font-semibold text-heading"><T uz={"E'lon matni"} en={"Announcement text"} /></span>
          <textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={500} rows={3} className="field py-2" required />
        </label>
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-semibold text-heading"><T uz={"Kimga"} en={"For"} /></span>
            <select value={target} onChange={(event) => setTarget(event.target.value)} className="field h-10">
              <option value="all">{en ? "Everyone (on every page of the site)" : "Hammaga (saytning barcha sahifalarida)"}</option>
              {data.classes.map((row) => (
                <option key={row.id} value={row.id}>
                  Faqat {row.name}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn-primary h-10">
            <Megaphone className="size-4" aria-hidden />{" "}<T uz={"E'lon qilish"} en={"Announce"} />
          </button>
        </div>
      </form>
      {data.announcements.length === 0 ? (
        <p className="text-ink-muted"><T uz={"E'lon yo'q."} en={"No announcements."} /></p>
      ) : (
        <ul className="space-y-2">
          {data.announcements.map((note) => (
            <li key={note.id} className="card flex items-start gap-3 p-3">
              <div className="min-w-0 flex-1">
                <p className="whitespace-pre-line text-ink">{note.text}</p>
                <p className="mt-1 text-xs text-ink-muted">
                  {note.class_id === null ? <T uz={"Hammaga"} en={"Everyone"} /> : (className[note.class_id] ?? "sinf")} · {ago(note.created_at, en)}
                </p>
              </div>
              <button type="button" className="btn h-8 px-2 text-bad" aria-label={(en ? "Delete" : "O'chirish")} onClick={() => act({ type: "deleteAnnouncement", id: note.id }, (en ? "Delete this announcement?" : "E'lon o'chirilsinmi?"))}>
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
  const en = useEn();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("");
  const pushes = data.pushes ?? [];
  return (
    <section className="card space-y-3 p-4">
      <div>
        <h3 className="flex items-center gap-2 font-semibold text-heading">
          <Smartphone className="size-4" aria-hidden />{" "}<T uz={"Ilovaga bildirishnoma"} en={"App notification"} />
        </h3>
        <p className="mt-1 text-sm text-ink-muted">
          <T uz={"Android ilovasi (1.1 va undan yangi) o'rnatilgan hamma o'quvchilarning telefoniga chiqadi, odatda 15 daqiqa ichida. Bosilsa, ilova ochiladi."} en={"It reaches the phones of all students with the Android app (1.1 or newer), usually within 15 minutes. Tapping it opens the app."} />
        </p>
      </div>
      <form
        className="space-y-3"
        onSubmit={async (event) => {
          event.preventDefault();
          if (await act({ type: "sendPush", title, body, link }, (en ? "Send the notification to the phones of all students with the app?" : "Bildirishnoma ilovasi bor hamma o'quvchilarning telefoniga yuborilsinmi?"))) {
            setBody("");
            setLink("");
          }
        }}
      >
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold text-heading"><T uz={"Sarlavha"} en={"Title"} /></span>
          <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={60} placeholder={(en ? "SAT Math" : "SAT Math")} className="field h-10" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-semibold text-heading"><T uz={"Matn"} en={"Text"} /></span>
          <textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={300} rows={2} className="field py-2" required />
        </label>
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-semibold text-heading"><T uz={"Havola (ixtiyoriy)"} en={"Link (optional)"} /></span>
            <input value={link} onChange={(event) => setLink(event.target.value)} maxLength={200} placeholder="/mashq" className="field h-10" />
          </label>
          <button type="submit" className="btn-primary h-10">
            <Send className="size-4" aria-hidden />{" "}<T uz={"Yuborish"} en={"Send"} />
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
                  {ago(row.created_at, en)}
                  {row.link ? ` · ${row.link}` : ""}
                </p>
              </div>
              <button type="button" className="btn h-8 px-2 text-bad" aria-label={(en ? "Delete" : "O'chirish")} onClick={() => act({ type: "deletePush", id: row.id }, (en ? "Delete this notification from the list? Ones already delivered stay on phones." : "Bu bildirishnoma ro'yxatdan o'chirilsinmi? Telefonga chiqib bo'lganlari qoladi."))}>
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
  const en = useEn();
  const [showResolved, setShowResolved] = useState(false);
  const open = data.reports.filter((row) => row.resolved_at === null);
  const rows = showResolved ? data.reports : open;
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-muted">
        <T uz={"O'quvchilar savol ostidagi \"Xato bormi?\" tugmasi bilan yuborgan xabarlar. Savolni tekshiring; xato bo'lsa, uni kontentda tuzatish kerak (dasturchiga yoki men orqali), so'ng \"Hal qilindi\" ni bosing."} en={"Messages students sent with the “Found a mistake?” button under a question. Check the question; if there is an error it has to be fixed in the content (by a developer or through me), then press “Resolved”."} />
      </p>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={showResolved} onChange={(event) => setShowResolved(event.target.checked)} />{" "}<T uz={"Hal qilinganlarni ham ko'rsatish"} en={"Show resolved ones too"} />
      </label>
      {rows.length === 0 ? (
        <p className="text-ink-muted">{open.length === 0 ? <T uz={"Ochiq xabar yo'q."} en={"No open reports."} /> : <T uz={"Xabar yo'q."} en={"No reports."} />}</p>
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
                      <T uz={`${row.kind}: ${row.ref} (savol topilmadi)`} en={`${row.kind}: ${row.ref} (question not found)`} />
                    )}
                  </p>
                  {row.target && <p className="mt-1 text-sm text-ink-muted">{row.target.promptUz}</p>}
                  <p className="mt-2 whitespace-pre-line rounded-lg bg-surface-2 px-3 py-2 text-sm text-ink">{row.text}</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {row.student ? `${row.student}${row.class_name ? ` (${row.class_name})` : ""}` : <T uz={"Kirmagan foydalanuvchi"} en={"Signed-out user"} />} · {ago(row.created_at, en)}
                    {row.resolved_at && <T uz={` · hal qilindi ${ago(row.resolved_at, en)}`} en={` · resolved ${ago(row.resolved_at, en)}`} />}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {!row.resolved_at && (
                    <button type="button" className="btn h-8 px-2 text-xs" onClick={() => act({ type: "resolveReport", id: row.id })}>
                      <CheckCircle2 className="size-3.5" aria-hidden />{" "}<T uz={"Hal qilindi"} en={"Resolved"} />
                    </button>
                  )}
                  <button type="button" className="btn h-8 px-2 text-bad" aria-label={(en ? "Delete" : "O'chirish")} onClick={() => act({ type: "deleteReport", id: row.id }, (en ? "Delete this report?" : "Xabar o'chirilsinmi?"))}>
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
  const en = useEn();
  const [password, setPassword] = useState("");
  const [next, setNext] = useState("");
  const [message, setMessage] = useState("");
  return (
    <div className="space-y-5">
      <form
        className="card max-w-md space-y-3 p-4"
        onSubmit={async (event) => {
          event.preventDefault();
          if (next.length < 8) return setMessage((en ? "The new password needs at least 8 characters." : "Yangi parol kamida 8 belgi bo'lsin."));
          const result = await call("/api/admin/session", { action: "password", password, next });
          setMessage(result.ok ? (en ? "Password changed. Admin sessions on other devices were closed." : "Parol o'zgardi. Boshqa qurilmalardagi admin sessiyalari yopildi.") : (en ? "The current password is wrong." : "Joriy parol noto'g'ri."));
          if (result.ok) {
            setPassword("");
            setNext("");
          }
        }}
      >
        <h3 className="font-serif text-xl text-heading"><T uz={"Parolni o'zgartirish"} en={"Change password"} /></h3>
        <input type="password" placeholder={(en ? "Current password" : "Joriy parol")} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" className="field h-10" required />
        <input type="password" placeholder={(en ? "New password (at least 8 characters)" : "Yangi parol (kamida 8 belgi)")} value={next} onChange={(event) => setNext(event.target.value)} autoComplete="new-password" className="field h-10" required />
        {message && <p className="text-sm text-ink-muted">{message}</p>}
        <button type="submit" className="btn-primary">
          <T uz={"Saqlash"} en={"Save"} />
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
        <LogOut className="size-4" aria-hidden />{" "}<T uz={"Admin paneldan chiqish"} en={"Sign out of the admin panel"} />
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------

export function AdminPanel({ options: source }: { options: AdminOptions }) {
  const en = useEn();
  const options = useMemo(() => {
    if (!en) return source;
    const english = (rows: Option[]) => rows.map((row) => ({ ...row, label: row.labelEn ?? row.label }));
    return { lessons: english(source.lessons), topics: english(source.topics), forms: english(source.forms), titles: source.titlesEn ?? source.titles };
  }, [en, source]);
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
    else setError((en ? "Could not load the data." : "Ma'lumotlarni yuklab bo'lmadi."));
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
        setError(code === "taken" ? (en ? "This class already has a student with that name." : "Bu sinfda shu ismli o'quvchi bor.") : (en ? "Could not do that. Check the fields." : "Amalni bajarib bo'lmadi. Maydonlarni tekshiring."));
        return false;
      }
      await loadData();
      return true;
    },
    [loadData, loadSession],
  );

  if (!session) return <p className="mt-8 text-ink-muted"><T uz={"Yuklanmoqda…"} en={"Loading…"} /></p>;
  if (!session.database) {
    return (
      <div className="card mt-6 space-y-2 p-6 text-ink-muted">
        <p className="font-semibold text-heading"><T uz={"Ma'lumotlar bazasi ulanmagan."} en={"The database is not connected."} /></p>
        <p className="text-sm leading-relaxed">
          <T uz={"Admin panel Cloudflare D1 bazasida ishlaydi (Worker'dagi"} en={"The admin panel runs on the Cloudflare D1 database (the"} />{" "}<code><T uz={"DB"} en={"DB"} /></code>{" "}<T uz={"bog'lanishi). Baza birinchi deploy paytida avtomatik yaratiladi. Agar bu xabar deploydan keyin ham chiqsa, Cloudflare panelida Worker sozlamalarini tekshiring."} en={"binding in the Worker). The database is created automatically on the first deploy. If this message still appears after deploying, check the Worker settings in the Cloudflare panel."} />
        </p>
      </div>
    );
  }
  if (!session.signedIn) return <Gate session={session} onDone={() => void loadSession()} />;

  return (
    <div className="mt-6">
      <nav className="flex flex-wrap gap-1 rounded-lg border border-line bg-surface p-1" aria-label={(en ? "Admin sections" : "Admin bo'limlari")}>
        {TABS.map(({ id, label, labelEn, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-current={tab === id ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm ${tab === id ? "bg-selected font-semibold text-on-selected" : "text-ink hover:bg-hover"}`}
          >
            <Icon className="size-4" aria-hidden /> {en ? labelEn : label}
            {id === "errors" && data && data.reports.some((row) => row.resolved_at === null) && (
              <span className="rounded-full bg-bad px-1.5 text-xs font-bold text-white">{data.reports.filter((row) => row.resolved_at === null).length}</span>
            )}
          </button>
        ))}
        <button type="button" className="ml-auto inline-flex items-center gap-1 rounded-md px-2 text-sm text-ink-muted hover:bg-hover" onClick={() => void loadData()} title={(en ? "Refresh" : "Yangilash")}>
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
          <p className="text-ink-muted"><T uz={"Yuklanmoqda…"} en={"Loading…"} /></p>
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
