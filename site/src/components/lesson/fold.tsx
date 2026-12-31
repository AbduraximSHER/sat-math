"use client";

import { T } from "@/components/t";
import { useEffect, useRef } from "react";

/** A long lesson section that stays folded until the reader opens it or follows a link to it. */
export function Fold({ id, title, children }: { id: string; title: React.ReactNode; children: React.ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const openIfAsked = () => {
      if (window.location.hash !== `#${id}` || !box.current) return;
      box.current.open = true;
      box.current.scrollIntoView({ block: "start" });
    };
    const onClick = (event: MouseEvent) => {
      if ((event.target as Element | null)?.closest(`a[href="#${id}"]`) && box.current) box.current.open = true;
    };
    openIfAsked();
    window.addEventListener("hashchange", openIfAsked);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("hashchange", openIfAsked);
      document.removeEventListener("click", onClick, true);
    };
  }, [id]);
  return (
    <details ref={box} id={id} className="group mt-10 scroll-mt-20">
      <summary className="card flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 hover:border-brand">
        <h2 className="font-serif text-2xl text-heading">{title}</h2>
        <span className="no-print shrink-0 text-sm text-brand group-open:hidden"><T uz={"ochish"} en={"open"} /></span>
        <span className="no-print hidden shrink-0 text-sm text-brand group-open:inline"><T uz={"yopish"} en={"close"} /></span>
      </summary>
      <div className="mt-4">{children}</div>
    </details>
  );
}
