import Image from "next/image";
import type { ExamItem } from "@/lib/exam";

export const figureUrl = (name: string) => `/figures/exam/${name}.svg`;

/** The drawing that belongs to a test question. The description is enough to solve it without seeing it. */
export function ExamFigure({ item, className = "" }: { item: ExamItem; className?: string }) {
  if (!item.figure) return null;
  return (
    <Image
      src={figureUrl(item.figure)}
      alt={item.altEn ?? ""}
      width={420}
      height={380}
      unoptimized
      priority
      className={`h-auto w-full max-w-[26rem] rounded-lg border border-line bg-white p-1.5 ${className}`}
    />
  );
}
