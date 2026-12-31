import { T } from "@/components/t";
import { ClassHub } from "@/components/class-hub";
import { SignedInOnly } from "@/components/hold-gate";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Darsda",
  description: "Jonli viktorina, davomat, ustozga savol, sinf reytingi va kurs sertifikati.",
  robots: { index: false, follow: false },
};

export default function ClassPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading"><T uz={"Darsda"} en={"In class"} /></h1>
      <p className="mt-2 text-ink-muted"><T uz={"Jonli viktorina, davomat, ustozga savol, sinf reytingi va sertifikat."} en={"Live quiz, attendance, questions to the teacher, the class rating and your certificate."} /></p>
      <SignedInOnly>
        <ClassHub />
      </SignedInOnly>
    </div>
  );
}
