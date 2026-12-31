import type { Metadata } from "next";
import { StudentLogin } from "@/components/student-login";

export const metadata: Metadata = {
  title: "Sinfga kirish",
  description: "Sinf kodi, ism va PIN bilan kiring: natijalar akkauntda saqlanadi va o'qituvchiga ko'rinadi.",
  alternates: { canonical: "/kirish" },
  robots: { index: false },
};

export default function SignInPage() {
  return (
    <div className="reading mx-auto max-w-3xl">
      <p className="text-sm font-bold tracking-wide text-brand">O&apos;QUVCHI UCHUN</p>
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading sm:text-[2.5rem]">Sinfga kirish</h1>
      <p className="prose-text mt-2 text-ink-muted">
        O&apos;qituvchingiz bergan sinf kodi bilan kiring. Natijalar, test ballari va topshiriqlar akkauntda saqlanadi: boshqa qurilmada
        ham davom ettirasiz.
      </p>
      <p className="prose-text mt-2 text-ink-muted">Darslar va testlar faqat sinfga kirgan o&apos;quvchiga ko&apos;rinadi.</p>
      <StudentLogin />
    </div>
  );
}
