import { T } from "@/components/t";
import type { Metadata } from "next";
import { HoldGate } from "@/components/hold-gate";
import { PlacementView } from "@/components/placement-view";
import { allLessons } from "@/lib/guide";

export const metadata: Metadata = {
  title: "Daraja aniqlash testi",
  description: "24 savol, 4 bosqich: matematika darajangizni va qaysi darsdan boshlashni ko'rsatadi. Natija o'qituvchiga boradi.",
  alternates: { canonical: "/daraja" },
};

export default function PlacementPage() {
  const lessons = allLessons().map(({ lesson }) => ({ code: lesson.code, title: lesson.titleUz }));
  return (
    <div className="reading mx-auto max-w-3xl">
      <p className="text-sm font-bold tracking-wide text-brand"><T uz={"O'QUVCHI UCHUN"} en={"FOR STUDENTS"} /></p>
      <h1 className="mt-1 font-serif text-[2.1rem] leading-tight text-heading sm:text-[2.5rem]"><T uz={"Daraja aniqlash testi"} en={"Level test"} /></h1>
      <HoldGate>
        <PlacementView lessons={lessons} />
      </HoldGate>
    </div>
  );
}
