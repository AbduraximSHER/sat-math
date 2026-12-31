"use client";

import { T } from "@/components/t";
import { RotateCcw } from "lucide-react";
import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <article className="reading mx-auto max-w-2xl py-10 text-center">
      <h1 className="font-serif text-3xl text-heading"><T uz={"Nimadir buzildi"} en={"Something went wrong"} /></h1>
      <p className="prose-text mt-3 text-ink-muted">
        <T uz={"Sahifani ochishda xato bo'ldi. Internet aloqasini tekshirib, qayta urinib ko'ring."} en={"The page could not be opened. Check your internet connection and try again."} />
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn-primary h-10 px-4">
          <RotateCcw className="size-4" aria-hidden />{" "}<T uz={"Qayta urinish"} en={"Try again"} />
        </button>
        <Link href="/" className="btn h-10 px-4">
          <T uz={"Bosh sahifa"} en={"Home"} />
        </Link>
      </div>
    </article>
  );
}
