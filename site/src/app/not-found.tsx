import { T } from "@/components/t";
import { Search } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <article className="reading mx-auto max-w-2xl py-10 text-center">
      <p className="font-serif text-7xl text-heading">404</p>
      <h1 className="mt-4 font-serif text-3xl text-heading"><T uz={"Bu sahifa yo'q"} en={"This page does not exist"} /></h1>
      <p className="prose-text mt-3 text-ink-muted">
        <T uz={"Manzil noto'g'ri yozilgan yoki dars hali kitobga kirmagan. Darsni ro'yxatdan yoki qidiruvdan toping."} en={"The address is wrong or the lesson is not in the book yet. Find it in the list or by search."} />
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-primary h-10 px-4">
          <T uz={"Bosh sahifa"} en={"Home"} />
        </Link>
        <Link href="/dars/0.1" className="btn h-10 px-4">
          <Search className="size-4" aria-hidden />{" "}<T uz={"Birinchi dars"} en={"First lesson"} />
        </Link>
      </div>
    </article>
  );
}
