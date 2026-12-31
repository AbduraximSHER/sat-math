import { T } from "@/components/t";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Davomat",
  robots: { index: false, follow: false },
};

/** A phone camera that scans the attendance QR code lands here; the app opens the same link itself. */
export default function AttendancePage() {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading"><T uz={"Davomat"} en={"Attendance"} /></h1>
      <div className="card mt-5 space-y-2 p-5 text-ink">
        <p>
          <T uz={"Davomatni"} en={"Mark attendance in the"} />{" "}<b><T uz={"SAT Math"} en={"SAT Math"} /></b>{" "}<T uz={"ilovasida belgilang:"} en={"app:"} />{" "}<b><T uz={"Profil → Darsda → Keldim"} en={"Profile → In class → I'm here"} /></b><T uz={", so'ng o'qituvchi ekranidagi QR kodni skanerlang yoki kod ostidagi 6 raqamni yozing."} en={", then scan the QR code on the teacher's screen or type the 6 digits under it."} />
        </p>
        <p className="text-sm text-ink-muted"><T uz={"Kod har 20 soniyada almashadi."} en={"The code changes every 20 seconds."} /></p>
      </div>
    </div>
  );
}
