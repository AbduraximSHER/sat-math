"use client";

import { T } from "@/components/t";
import { useEn } from "@/components/prefs";
import { Calculator, ExternalLink, Sigma, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { M } from "@/components/text";

const DESMOS = "https://www.desmos.com/calculator";

/** The SAT reference sheet, as given on test day. */
const REFERENCE: { en: string; uz: string; formulas: string[] }[] = [
  { en: "Circle", uz: "Doira", formulas: ["A = πr^2", "C = 2πr"] },
  { en: "Rectangle", uz: "To'g'ri to'rtburchak", formulas: ["A = ℓw"] },
  { en: "Triangle", uz: "Uchburchak", formulas: ["A = ½bh"] },
  {
    en: "Right triangle",
    uz: "To'g'ri burchakli uchburchak",
    formulas: ["c^2 = a^2 + b^2"],
  },
  {
    en: "Special right triangles",
    uz: "Maxsus uchburchaklar",
    formulas: ["30°-60°-90°: x, x√3, 2x", "45°-45°-90°: s, s, s√2"],
  },
  {
    en: "Rectangular prism",
    uz: "To'g'ri burchakli parallelepiped",
    formulas: ["V = ℓwh"],
  },
  { en: "Cylinder", uz: "Silindr", formulas: ["V = πr^2h"] },
  { en: "Sphere", uz: "Shar", formulas: ["V = (4/3)πr^3"] },
  { en: "Cone", uz: "Konus", formulas: ["V = (1/3)πr^2h"] },
  { en: "Pyramid", uz: "Piramida", formulas: ["V = (1/3)ℓwh"] },
];

const FACTS: [string, string][] = [
  [
    "The number of degrees of arc in a circle is 360.",
    "Aylanadagi yoy graduslari soni 360.",
  ],
  [
    "The number of radians of arc in a circle is 2π.",
    "Aylanadagi yoy radianlari soni 2π.",
  ],
  [
    "The sum of the measures in degrees of the angles of a triangle is 180.",
    "Uchburchak burchaklari yig'indisi 180°.",
  ],
];

function Panel({
  title,
  onClose,
  wide = false,
  hidden = false,
  children,
}: {
  title: string;
  onClose: () => void;
  wide?: boolean;
  hidden?: boolean;
  children: React.ReactNode;
}) {
  const en = useEn();
  useEffect(() => {
    if (hidden) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, hidden]);
  // A portal keeps the panel clear of the sticky, blurred toolbar, which would otherwise trap a fixed child.
  return createPortal(
    <aside
      role="dialog"
      aria-label={title}
      className={`${hidden ? "hidden " : ""}fixed inset-x-0 bottom-0 z-40 flex h-[70dvh] flex-col border-t border-line bg-surface shadow-2xl lg:inset-y-0 lg:right-0 lg:left-auto lg:h-auto lg:border-t-0 lg:border-l ${
        wide ? "lg:w-[46vw]" : "lg:w-[26rem]"
      }`}
    >
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <p className="font-semibold text-heading">{title}</p>
        <button
          type="button"
          onClick={onClose}
          className="btn size-8 px-0"
          aria-label={(en ? "Close" : "Yopish")}
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </aside>,
    document.body,
  );
}

export function ReferenceSheet() {
  return (
    <div className="space-y-4 p-4 text-sm">
      <div className="grid grid-cols-2 gap-2">
        {REFERENCE.map((row) => (
          <div
            key={row.en}
            className="rounded-lg border border-line bg-surface-2 p-3"
          >
            <p className="font-semibold text-heading">{row.uz}</p>
            <p lang="en" className="text-xs italic text-ink-muted">
              {row.en}
            </p>
            {row.formulas.map((formula) => (
              <p
                key={formula}
                className="mt-1 font-serif text-base text-heading"
              >
                <M>{formula}</M>
              </p>
            ))}
          </div>
        ))}
      </div>
      <ul className="space-y-1.5">
        {FACTS.map(([en, uz]) => (
          <li key={en} className="rounded-lg bg-surface-2 px-3 py-2">
            <span className="text-uz">{uz}</span>{" "}
            <span lang="en" className="text-xs text-ink-muted">
              {en}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Calculator and reference sheet buttons, with their side panels. Both are allowed on every SAT Math question. */
export function ExamTools() {
  const en = useEn();
  const [open, setOpen] = useState<"calc" | "ref" | null>(null);
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={() => setOpen(open === "calc" ? null : "calc")}
          aria-pressed={open === "calc"}
          className="btn h-9 px-2.5 text-sm"
          title={(en ? "Desmos calculator" : "Desmos kalkulyatori")}
        >
          <Calculator className="size-4" aria-hidden />
          <span className="hidden sm:inline"><T uz={"Kalkulyator"} en={"Calculator"} /></span>
        </button>
        <button
          type="button"
          onClick={() => setOpen(open === "ref" ? null : "ref")}
          aria-pressed={open === "ref"}
          className="btn h-9 px-2.5 text-sm"
          title={(en ? "Formula sheet" : "Formulalar varag'i")}
        >
          <Sigma className="size-4" aria-hidden />
          <span className="hidden sm:inline"><T uz={"Formulalar"} en={"Formulas"} /></span>
        </button>
      </div>
      {/* The calculator stays mounted once opened, so its work survives closing the panel. */}
      {(open === "calc" || loaded) && (
        <Panel
          title={(en ? "Desmos calculator" : "Desmos kalkulyatori")}
          onClose={() => setOpen(null)}
          wide
          hidden={open !== "calc"}
        >
          <div className="flex h-full flex-col">
            <iframe
              src={DESMOS}
              title={(en ? "Desmos graphing calculator" : "Desmos graphing calculator")}
              className="min-h-0 w-full flex-1 border-0 bg-white"
              onLoad={() => setLoaded(true)}
              allow="clipboard-write"
            />
            <a
              href={DESMOS}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 border-t border-line px-4 py-2 text-xs text-ink-muted hover:text-ink"
            >
              <ExternalLink className="size-3.5" aria-hidden />{" "}<T uz={"Kalkulyator ko'rinmasa, yangi oynada oching"} en={"If the calculator does not appear, open it in a new window"} />
            </a>
          </div>
        </Panel>
      )}
      {open === "ref" && (
        <Panel
          title={(en ? "Formula sheet (Reference)" : "Formulalar varag'i (Reference)")}
          onClose={() => setOpen(null)}
        >
          <ReferenceSheet />
        </Panel>
      )}
    </>
  );
}
