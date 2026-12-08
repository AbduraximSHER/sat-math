import type { Route } from "@/lib/exam";

/**
 * An estimated SAT Math score from raw correct answers.
 *
 * College Board does not publish its scoring tables, and the real test weights
 * questions individually. This is a transparent approximation: the harder
 * second module reaches 800, the easier one tops out below 600, as on the real
 * test. It is shown to students as an estimate with a range.
 */
export const MODULE_SIZE = 22;

export function estimateScore(route: Route, m1Correct: number, m2Correct: number, hardThreshold: number) {
  const raw = m1Correct + m2Correct;
  const m2Share = m2Correct / MODULE_SIZE;
  let point: number;
  if (route === "hard") {
    // Module 1 above the routing line counts 40%, module 2 counts 60%: 450 to 800.
    const m1Share = (m1Correct - hardThreshold) / (MODULE_SIZE - hardThreshold);
    point = 450 + 350 * (0.4 * Math.max(0, m1Share) + 0.6 * m2Share);
  } else {
    // The easier module 2 caps the score below 600, as on the real test.
    const m1Share = m1Correct / Math.max(1, hardThreshold - 1);
    point = 200 + 390 * (0.4 * Math.min(1, m1Share) + 0.6 * m2Share);
  }
  const round = (value: number) => Math.round(value / 10) * 10;
  const clamp = (value: number) => Math.min(800, Math.max(200, value));
  const center = clamp(round(point));
  return { raw, point: center, low: clamp(center - 40), high: clamp(center + 40) };
}

export function routeFor(m1Correct: number, hardThreshold: number): Route {
  return m1Correct >= hardThreshold ? "hard" : "easy";
}
