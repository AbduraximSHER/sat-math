"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ExamResults } from "@/components/exam-results";
import { ExamRunner } from "@/components/exam-runner";
import { useExamHistory } from "@/lib/exam-history";
import { useTestLock } from "@/lib/account";
import { HOLD_MESSAGE, TEST_LOCK_MESSAGE } from "@/lib/test-lock";

/** /test/N runs the test; /test/N?natija=<time> reopens a saved result. */
export function ExamPage({ form }: { form: number }) {
  const params = useSearchParams();
  const history = useExamHistory();
  const wanted = params.get("natija");
  const lock = useTestLock();
  if (wanted) {
    const attempt = history.find((row) => row.form === form && String(row.finishedAt) === wanted);
    if (attempt) return <ExamResults attempt={attempt} />;
    return (
      <p className="card mt-6 p-6 text-center text-ink-muted">
        Bu natija shu qurilmada topilmadi. <Link href="/test" className="text-brand underline">Variantlar ro&apos;yxati</Link>
      </p>
    );
  }
  if (!lock.ready) return <p className="mt-8 text-ink-muted">Yuklanmoqda…</p>;
  if (lock.locked(form)) {
    return (
      <div className="card mt-6 space-y-3 p-6 text-center">
        <p className="text-3xl" aria-hidden>
          🔒
        </p>
        <p className="font-semibold text-heading">{lock.hold ? HOLD_MESSAGE : TEST_LOCK_MESSAGE}</p>
        {!lock.signedIn && (
          <p className="text-sm text-ink-muted">
            Sinfingizdagi o&apos;quvchi bo&apos;lsangiz, avval{" "}
            <Link href="/kirish" className="text-brand underline">
              kiring
            </Link>
            .
          </p>
        )}
        <p className="text-sm">
          <Link href="/test" className="text-brand underline">
            Variantlar ro&apos;yxati
          </Link>
        </p>
      </div>
    );
  }
  return <ExamRunner form={form} />;
}
