import { T } from "@/components/t";
import Link from "next/link";

/** Switch between the lesson banks and the SAT-style question set. */
export function PracticeTabs({ active }: { active: "bank" | "sat" }) {
  const tabs = [
    { id: "bank", href: "/mashq", label: <T uz="Dars savollari" en="Lesson questions" />, hint: <T uz="javob yoziladi" en="typed answer" /> },
    { id: "sat", href: "/mashq/sat", label: <T uz="SAT uslubida" en="SAT style" />, hint: <T uz="A–D variantli" en="multiple choice A–D" /> },
  ] as const;
  return (
    <nav aria-label="Mashq turi · Practice type" className="mt-4 grid grid-cols-2 gap-1 rounded-lg border border-line bg-surface p-1">
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          aria-current={active === tab.id ? "page" : undefined}
          className={`rounded-md px-3 py-2 text-center text-sm ${
            active === tab.id ? "bg-selected font-semibold text-on-selected" : "text-ink hover:bg-hover"
          }`}
        >
          {tab.label} <span className={active === tab.id ? "opacity-80" : "text-ink-muted"}>· {tab.hint}</span>
        </Link>
      ))}
    </nav>
  );
}
