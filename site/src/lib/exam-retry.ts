import { normalize, parseRat } from "@/lib/answer-check";
import type { ExamItem } from "@/lib/exam";

/** Compare a second try with the stored answer, on this device: a choice's text, or an equal number. */
export function sameAnswer(item: ExamItem, given: string, answer: string): boolean {
  if (item.type === "mc") return item.choices?.find((row) => row.letter === given)?.en === answer;
  const clean = (text: string) => normalize(text).replace(/\s+/g, "").replace(/pi/gi, "π");
  const a = parseRat(clean(given));
  const b = parseRat(clean(answer));
  if (a && b) return a.n * b.d === b.n * a.d;
  return clean(given) !== "" && clean(given) === clean(answer);
}
