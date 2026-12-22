import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Davomat",
  robots: { index: false, follow: false },
};

/** A phone camera that scans the attendance QR code lands here; the app opens the same link itself. */
export default function AttendancePage() {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading">Davomat</h1>
      <div className="card mt-5 space-y-2 p-5 text-ink">
        <p>
          Davomatni <b>SAT Math</b> ilovasida belgilang: <b>Profil → Darsda → Keldim</b>, so&apos;ng o&apos;qituvchi ekranidagi QR kodni skanerlang yoki kod ostidagi 6
          raqamni yozing.
        </p>
        <p className="text-sm text-ink-muted">Kod har 20 soniyada almashadi.</p>
      </div>
    </div>
  );
}
