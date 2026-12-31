import { T } from "@/components/t";
import { AttendLink } from "@/components/attend-link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Davomat",
  robots: { index: false, follow: false },
};

/** A phone camera that scans the attendance QR code lands here, and the attendance is marked on this page. */
export default function AttendancePage() {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading"><T uz={"Davomat"} en={"Attendance"} /></h1>
      <div className="card mt-5 space-y-2 p-5 text-ink">
        <AttendLink />
        <p className="text-sm text-ink-muted"><T uz={"Kod har 20 soniyada almashadi."} en={"The code changes every 20 seconds."} /></p>
      </div>
    </div>
  );
}
