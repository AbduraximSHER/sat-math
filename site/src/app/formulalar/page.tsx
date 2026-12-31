import { FORMULA_EN } from "@/lib/formula-en";
import { T } from "@/components/t";
import type { Metadata } from "next";
import { M } from "@/components/text";
import { guide } from "@/lib/guide";

export const metadata: Metadata = {
  title: "Formulalar",
  description: "Imtihon beradigan formulalar va yodda turishi kerak bo'lganlari: yuza, hajm, aylana, burchak koeffitsienti, foiz o'zgarishi.",
  alternates: { canonical: "/formulalar" },
};

export default function FormulasPage() {
  const [onSheet, memorize] = guide.formulaTables;
  return (
    <article className="reading mx-auto max-w-3xl">
      <p className="text-sm font-bold tracking-wide text-brand"><T uz={"MA'LUMOTNOMA"} en={"REFERENCE"} /></p>
      <h1 className="mt-1 font-serif text-[2.3rem] leading-tight text-heading"><T uz={"Formula varaqasi"} en={"Formula sheet"} /></h1>
      <p className="prose-text mt-3">
        <T uz={"Imtihon yuza, hajm, aylana va maxsus uchburchaklar faktlarini beradi. Burchak koeffitsienti, foiz o'zgarishi va funksiya yozuvi varaqada yo'q. Ular yodda turadi."} en={"The exam gives area, volume, circle and special triangle facts. Slope, percent change and function notation are not on the sheet. You need to remember them."} />
      </p>
      <FormulaTable title={<T uz="Varaqada bor" en="On the sheet" />} note={<T uz="Imtihonda ekranda ochiladi." en="Opens on screen during the exam." />} table={onSheet} />
      <FormulaTable title={<T uz="Yodda turishi kerak" en="To memorise" />} note={<T uz="Varaqda yo'q — sinfda yodlatiladi." en="Not on the sheet — memorised in class." />} table={memorize} />
    </article>
  );
}

function FormulaTable({ title, note, table }: { title: React.ReactNode; note: React.ReactNode; table: { headers: string[]; rows: string[][] } }) {
  return (
    <section className="avoid-break mt-10">
      <h2 className="font-serif text-2xl text-heading">{title}</h2>
      <p className="mt-1 text-sm text-ink-muted">{note}</p>
      <div className="mt-3 overflow-x-auto rounded-xl border border-line">
        <table className="w-full border-collapse text-[0.95rem]">
          <thead>
            <tr className="bg-selected text-left text-on-selected">
              {table.headers.map((header) => (
                <th key={header} className="px-3 py-2 font-semibold">
                  <T uz={header} en={FORMULA_EN[header] ?? header} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row.join("|")} className="bg-surface odd:bg-surface-2">
                {row.map((cell, index) => (
                  <td key={index} className={`border-t border-line px-3 py-2 align-top ${index === 1 ? "font-serif text-heading" : ""}`}>
                    {FORMULA_EN[cell] ? <T uz={<M>{cell}</M>} en={<M>{FORMULA_EN[cell]}</M>} /> : <M>{cell}</M>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
