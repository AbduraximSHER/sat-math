"use client";

import { T } from "@/components/t";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ExamResults } from "@/components/exam-results";
import { ExamRunner } from "@/components/exam-runner";
import { useExamHistory } from "@/lib/exam-history";
import { useTestLock } from "@/lib/account";
import { HOLD_MESSAGE, HOLD_MESSAGE_EN, TEST_LOCK_MESSAGE, TEST_LOCK_MESSAGE_EN } from "@/lib/test-lock";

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
        <T uz={"Bu natija shu qurilmada topilmadi."} en={"This result was not found on this device."} />{" "}<Link href="/test" className="text-brand underline"><T uz={"Variantlar ro'yxati"} en={"All versions"} /></Link>
      </p>
    );
  }
  if (!lock.ready) return <p className="mt-8 text-ink-muted"><T uz={"Yuklanmoqda…"} en={"Loading…"} /></p>;
  if (lock.locked(form)) {
    return (
      <div className="card mt-6 space-y-3 p-6 text-center">
        <p className="text-3xl" aria-hidden>
          🔒
        </p>
        <p className="font-semibold text-heading">{lock.hold ? <T uz={HOLD_MESSAGE} en={HOLD_MESSAGE_EN} /> : <T uz={TEST_LOCK_MESSAGE} en={TEST_LOCK_MESSAGE_EN} />}</p>
        {!lock.signedIn && (
          <p className="text-sm text-ink-muted">
            <T uz={"Sinfingizdagi o'quvchi bo'lsangiz, avval"} en={"If you are a student in a class, first"} />{" "}
            <Link href="/kirish" className="text-brand underline">
              <T uz={"kiring"} en={"sign in"} />
            </Link>
            .
          </p>
        )}
        <p className="text-sm">
          <Link href="/test" className="text-brand underline">
            <T uz={"Variantlar ro'yxati"} en={"All versions"} />
          </Link>
        </p>
      </div>
    );
  }
  return <ExamRunner form={form} />;
}
