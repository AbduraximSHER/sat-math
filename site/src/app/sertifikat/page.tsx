import { T } from "@/components/t";
import type { Metadata } from "next";
import { CertCheck } from "@/components/cert-check";

export const metadata: Metadata = {
  title: "Sertifikatni tekshirish",
  robots: { index: false, follow: false },
};

export default function CertificatePage() {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading"><T uz={"Sertifikatni tekshirish"} en={"Check a certificate"} /></h1>
      <p className="prose-text mt-2 text-ink-muted"><T uz={"Sertifikat pastidagi 10 belgili kodni yozing."} en={"Type the 10-character code at the bottom of the certificate."} /></p>
      <CertCheck />
    </div>
  );
}
