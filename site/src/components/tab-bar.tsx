"use client";

import { useEn } from "@/components/prefs";
import { T } from "@/components/t";
import { Dialog } from "@base-ui/react/dialog";
import { Menu } from "@base-ui/react/menu";
import {
  BookA,
  BookOpen,
  ChartColumn,
  ClipboardCheck,
  Compass,
  Home,
  LayoutGrid,
  Printer,
  RotateCcw,
  Search,
  Sigma,
  Target,
  Timer,
  X,
  type LucideIcon,
  GraduationCap,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { openSearch } from "@/components/search-dialog";
import type { IndexUnit } from "@/components/shell";
import { setChrome, useChrome } from "@/lib/chrome";
import { nextLesson } from "@/lib/plan";
import { useProgress } from "@/lib/progress";
import { useGate } from "@/lib/use-gate";
import { dayKey, dueReviews } from "@/lib/study";
import { badgeText, cleanPlaces, nextBar, TAB_ROOT, tabOf, tapTab, type BarState, type Place, type Places, type TabId } from "@/lib/tabs";

type PageTab = Exclude<TabId, "more">;

const TABS: { id: PageTab; label: string; en: string; icon: LucideIcon }[] = [
  { id: "home", label: "Bosh", en: "Home", icon: Home },
  { id: "lessons", label: "Darslar", en: "Lessons", icon: BookOpen },
  { id: "practice", label: "Mashq", en: "Practice", icon: Target },
  { id: "review", label: "Takrorlash", en: "Review", icon: RotateCcw },
];

const MORE: { href: string; label: string; en: string; icon: LucideIcon }[] = [
  { href: "/diagnostika", label: "Diagnostika", en: "Diagnostic", icon: Compass },
  { href: "/test", label: "To'liq test", en: "Full test", icon: Timer },
  { href: "/mini", label: "Mini-test", en: "Mini test", icon: ClipboardCheck },
  { href: "/natijam", label: "Natijalarim", en: "My results", icon: ChartColumn },
  { href: "/darsda", label: "Darsda", en: "In class", icon: GraduationCap },
  { href: "/formulalar", label: "Formulalar", en: "Formulas", icon: Sigma },
  { href: "/lugat", label: "Atamalar", en: "Glossary", icon: BookA },
  { href: "/varaq", label: "Mashq varag'i", en: "Worksheet", icon: Printer },
];

const STORE = "sat-tab-places";
const HOLD_MS = 450;

const quiet = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A light tap where the browser supports it (Android). iPhone browsers have no such API. */
function tick(): void {
  if (!quiet()) navigator.vibrate?.(8);
}

export const scrollToTop = () => window.scrollTo({ top: 0, behavior: quiet() ? "instant" : "smooth" });

/* ---- where each tab was left, for this browser session ---- */

let places: Places | null = null;

function getPlaces(): Places {
  if (!places) {
    try {
      places = cleanPlaces(JSON.parse(window.sessionStorage.getItem(STORE) ?? "{}"));
    } catch {
      places = {};
    }
  }
  return places;
}

function rememberPlace(): void {
  const { pathname, search } = window.location;
  const tab = tabOf(pathname);
  if (tab) getPlaces()[tab] = { url: pathname + search, y: Math.max(0, Math.round(window.scrollY)) };
}

function savePlaces(): void {
  rememberPlace();
  try {
    window.sessionStorage.setItem(STORE, JSON.stringify(getPlaces()));
  } catch {
    // Storage is blocked; the places still live until the page is reloaded.
  }
}

/** Follows the scroll: shrinks the bar, moves the title into the header, remembers the place. */
function useScrollChrome(pathname: string) {
  const bar = useRef<BarState>({ compact: false, anchor: 0 });
  const waiting = useRef<Place | null>(null);

  useEffect(() => {
    let frame = 0;
    function read() {
      frame = 0;
      const y = window.scrollY;
      bar.current = nextBar(bar.current, y, document.documentElement.scrollHeight - window.innerHeight);
      const header = document.querySelector<HTMLElement>("[data-app-header]");
      const heading = [...document.querySelectorAll<HTMLElement>("#main h1")].find((node) => node.offsetHeight > 0);
      const passed = Boolean(header && heading && heading.getBoundingClientRect().bottom < header.offsetHeight);
      const typing = Boolean(header?.querySelector(":focus-visible"));
      setChrome({ compact: bar.current.compact, title: bar.current.compact && passed && !typing ? (heading?.textContent ?? null) : null });
      if (!waiting.current) rememberPlace();
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    // Links inside a page leave it too, so note the place just before any click acts.
    document.addEventListener("click", rememberPlace, true);
    window.addEventListener("pagehide", savePlaces);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", rememberPlace, true);
      window.removeEventListener("pagehide", savePlaces);
    };
  }, []);

  useLayoutEffect(() => {
    const target = waiting.current;
    const settle = () => {
      waiting.current = null;
      bar.current = { compact: false, anchor: window.scrollY };
      setChrome({ compact: false, title: null });
    };
    if (!target || target.url.split("?")[0] !== pathname) {
      settle();
      return;
    }
    // The page may still be filling in; wait until it is tall enough, but not for long.
    let frame = 0;
    let tries = 0;
    const attempt = () => {
      const room = document.documentElement.scrollHeight - window.innerHeight;
      if (room < target.y && tries < 45) {
        tries += 1;
        frame = requestAnimationFrame(attempt);
        return;
      }
      window.scrollTo({ top: target.y, behavior: "instant" });
      settle();
    };
    attempt();
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return waiting;
}

/** Press and hold, right click or the keyboard's menu key. */
function useHold(onHold: () => void) {
  const timer = useRef(0);
  const held = useRef(false);
  const start = useRef({ x: 0, y: 0 });
  const stop = () => window.clearTimeout(timer.current);
  useEffect(() => stop, []);
  return {
    held,
    handlers: {
      onPointerDown: (event: React.PointerEvent) => {
        held.current = false;
        start.current = { x: event.clientX, y: event.clientY };
        if (event.pointerType === "mouse") return;
        stop();
        timer.current = window.setTimeout(() => {
          held.current = true;
          tick();
          // Lifting the finger sends one more click; let it pass before acting on clicks again.
          const lifted = () => window.setTimeout(() => (held.current = false), 300);
          window.addEventListener("pointerup", lifted, { once: true, capture: true });
          onHold();
        }, HOLD_MS);
      },
      onPointerMove: (event: React.PointerEvent) => {
        if (Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > 10) stop();
      },
      onPointerUp: stop,
      onPointerCancel: stop,
      onContextMenu: (event: React.MouseEvent) => {
        event.preventDefault();
        stop();
        if (!held.current) onHold();
      },
    },
  };
}

type Shortcut = { label: string; icon: LucideIcon; run: () => void };

function TabLink({
  tab,
  active,
  badge,
  shortcuts,
  onTap,
}: {
  tab: (typeof TABS)[number];
  active: boolean;
  badge: number;
  shortcuts: Shortcut[];
  onTap: () => void;
}) {
  const en = useEn();
  const [menu, setMenu] = useState(false);
  const [taps, setTaps] = useState(0);
  const link = useRef<HTMLAnchorElement>(null);
  const hold = useHold(() => setMenu(true));
  const Icon = tab.icon;
  return (
    <li className="min-w-0">
      <Link
        ref={link}
        href={TAB_ROOT[tab.id]}
        aria-current={active ? "page" : undefined}
        aria-haspopup={shortcuts.length > 0 ? "menu" : undefined}
        draggable={false}
        className="tab-item"
        {...(shortcuts.length > 0 ? hold.handlers : {})}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          if (hold.held.current) return;
          setTaps((count) => count + 1);
          tick();
          onTap();
        }}
      >
        <span className="relative">
          <Icon key={taps} size={21} strokeWidth={active ? 2.5 : 2} className={taps > 0 ? "tab-bounce" : ""} aria-hidden />
          {badge > 0 && (
            <span className="tab-badge" aria-hidden>
              {badgeText(badge)}
            </span>
          )}
        </span>
        <span className="tab-label"><T uz={tab.label} en={tab.en} /></span>
        {badge > 0 && <span className="sr-only">, bugun {badge} ta savol</span>}
      </Link>
      {shortcuts.length > 0 && (
        <Menu.Root open={menu} onOpenChange={(open) => (open || !hold.held.current) && setMenu(open)}>
          <Menu.Portal>
            <Menu.Positioner anchor={link} side="top" align="center" sideOffset={14} collisionPadding={12} className="z-50">
              <Menu.Popup
                finalFocus={link}
                aria-label={(en ? `${tab.label}: quick links` : `${tab.label}: tezkor o'tish`)}
                className="min-w-56 origin-bottom rounded-2xl border border-line bg-surface p-1.5 shadow-xl outline-none transition-[transform,opacity] duration-200 data-[ending-style]:scale-90 data-[ending-style]:opacity-0 data-[starting-style]:scale-90 data-[starting-style]:opacity-0"
              >
                {shortcuts.map(({ label, icon: ItemIcon, run }) => (
                  <Menu.Item
                    key={label}
                    onClick={run}
                    className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-[0.95rem] text-ink outline-none data-[highlighted]:bg-hover"
                  >
                    <ItemIcon className="size-4.5 shrink-0 text-brand" aria-hidden />
                    {label}
                  </Menu.Item>
                ))}
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      )}
    </li>
  );
}

function MoreMenu({ open, setOpen, pathname }: { open: boolean; setOpen: (open: boolean) => void; pathname: string }) {
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-black/45 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 lg:hidden" />
        <Dialog.Popup className="tab-more no-print lg:hidden">
          <Dialog.Title className="sr-only"><T uz={"Yana"} en={"More"} /></Dialog.Title>
          <ul className="grid grid-cols-2 gap-2">
            {MORE.map(({ href, label, en, icon: Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href} className="last:odd:col-span-2">
                  <Link
                    href={href}
                    onClick={() => {
                      tick();
                      setOpen(false);
                    }}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-13 items-center gap-2.5 rounded-2xl px-3 py-2 text-[0.95rem] leading-tight font-medium ${
                      active ? "bg-selected text-on-selected" : "bg-surface-2 text-ink hover:bg-hover"
                    }`}
                  >
                    <Icon className={`size-5 shrink-0 ${active ? "" : "text-brand"}`} aria-hidden />
                    <T uz={label} en={en} />
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                openSearch();
              }}
              className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-line bg-surface px-4 text-left text-ink-muted hover:bg-hover"
            >
              <Search className="size-5 shrink-0" aria-hidden />
              <span className="truncate"><T uz="Dars yoki atama qidirish" en="Search lessons or terms" /></span>
            </button>
            <Dialog.Close className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-selected text-on-selected">
              <X className="size-5" aria-hidden />
              <span className="sr-only"><T uz={"Yopish"} en={"Close"} /></span>
            </Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function TabBar({ units }: { units: IndexUnit[] }) {
  const en = useEn();
  const pathname = usePathname();
  const router = useRouter();
  const progress = useProgress();
  const compact = useChrome((chrome) => chrome.compact);
  const away = useChrome((chrome) => chrome.holds > 0 || chrome.drawer);
  const [more, setMore] = useState(false);
  const [moreTaps, setMoreTaps] = useState(0);
  const [today, setToday] = useState<string | null>(null);
  const waiting = useScrollChrome(pathname);

  // The day is only known in the browser; look again on every page, in case midnight has passed.
  useEffect(() => setToday(dayKey(Date.now())), [pathname]);

  const current = tabOf(pathname);
  const due = today ? dueReviews(progress.review, today).length : 0;

  const { order, titles } = useMemo(() => {
    const lessons = units.flatMap((unit) => unit.lessons);
    return {
      order: lessons.map((lesson) => lesson.code),
      titles: Object.fromEntries(lessons.map((lesson) => [lesson.code, lesson.titleUz])),
    };
  }, [units]);

  const last = progress.last && titles[progress.last] ? progress.last : null;
  const { current: gated } = useGate();
  const next = gated ?? (last ? nextLesson(progress, order, titles) : undefined);
  const go = (url: string) => () => router.push(url);
  const shortcuts: Partial<Record<PageTab, Shortcut[]>> = {
    lessons: [
      ...(last ? [{ label: (en ? `Last lesson: ${last}` : `Oxirgi dars: ${last}`), icon: BookOpen, run: go(`/dars/${last}`) }] : []),
      ...(next && next !== last ? [{ label: (en ? `Next lesson: ${next}` : `Keyingi dars: ${next}`), icon: ClipboardCheck, run: go(`/dars/${next}`) }] : []),
      { label: (en ? "Search lessons" : "Dars qidirish"), icon: Search, run: openSearch },
    ],
    practice: [
      { label: (en ? "Adaptive practice" : "Moslashuvchan mashq"), icon: Target, run: go(`/mashq?${last ? `dars=${last}&` : ""}daraja=moslashuvchan`) },
      { label: (en ? "SAT style" : "SAT uslubida"), icon: ClipboardCheck, run: go("/mashq/sat") },
      { label: (en ? "My mistakes" : "Xatolarim"), icon: RotateCcw, run: go("/mashq?rejim=xato") },
    ],
  };

  function tap(tab: PageTab) {
    rememberPlace();
    const result = tapTab(tab, pathname, window.scrollY, getPlaces());
    if (result.kind === "top") scrollToTop();
    else if (result.kind === "go") {
      waiting.current = { url: result.url, y: result.y };
      router.push(result.url, { scroll: false });
    }
  }

  if (pathname.startsWith("/admin")) return null;

  const index = current === "more" ? TABS.length : TABS.findIndex((tab) => tab.id === current);
  return (
    <>
      <nav
        aria-label={(en ? "Main sections" : "Asosiy bo'limlar")}
        data-compact={compact ? "on" : "off"}
        data-away={away ? "on" : "off"}
        inert={away}
        className="tab-bar no-print focus-hide lg:hidden"
      >
        <span
          aria-hidden
          className="tab-marker"
          style={{ transform: `translateX(${Math.max(0, index) * 100}%)`, opacity: index < 0 ? 0 : 1 }}
        />
        <ul className="grid grid-cols-5">
          {TABS.map((tab) => (
            <TabLink
              key={tab.id}
              tab={tab}
              active={current === tab.id}
              badge={tab.id === "review" ? due : 0}
              shortcuts={shortcuts[tab.id] ?? []}
              onTap={() => tap(tab.id)}
            />
          ))}
          <li className="min-w-0">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={more}
              className="tab-item w-full"
              data-active={current === "more" ? "on" : undefined}
              onClick={() => {
                setMoreTaps((count) => count + 1);
                tick();
                setMore(true);
              }}
            >
              <LayoutGrid key={moreTaps} size={21} strokeWidth={current === "more" ? 2.5 : 2} className={moreTaps > 0 ? "tab-bounce" : ""} aria-hidden />
              <span className="tab-label"><T uz="Yana" en="More" /></span>
            </button>
          </li>
        </ul>
      </nav>
      <MoreMenu open={more} setOpen={setMore} pathname={pathname} />
    </>
  );
}
