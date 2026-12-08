"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ExamResults } from "@/components/exam-results";
import { ExamRunner } from "@/components/exam-runner";
import { useExamHistory } from "@/lib/exam-history";

/** /test/N runs the test; /test/N?natija=<time> reopens a saved result. */
export function ExamPage({ form }: { form: number }) {
  const params = useSearchParams();
  const history = useExamHistory();
  const wanted = params.get("natija");
  if (wanted) {
    const attempt = history.find((row) => row.form === form && String(row.finishedAt) === wanted);
    if (attempt) return <ExamResults attempt={attempt} />;
    return (
      <p className="card mt-6 p-6 text-center text-ink-muted">
        Bu natija shu qurilmada topilmadi. <Link href="/test" className="text-brand underline">Variantlar ro&apos;yxati</Link>
      </p>
    );
  }
  return <ExamRunner form={form} />;
}
