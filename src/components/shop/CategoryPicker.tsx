"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import CategoryIcon from "./CategoryIcon";

type Choice = {
  slug: string;
  name: string;
  kind: "MEDICINE" | "EQUIPMENT";
  image: string | null;
  uploaded: boolean;
  href: string;
};

function Thumb({ c, size }: { c: Choice; size: "sm" | "lg" }) {
  const box = size === "sm" ? "h-6 w-6" : "h-14 w-14";
  return (
    <span className={`grid ${box} shrink-0 place-items-center overflow-hidden rounded-full bg-white ring-1 ring-line`}>
      {c.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={c.image} alt="" loading="eager" decoding="async" className={`h-full w-full ${c.uploaded ? "object-cover" : "object-contain p-0.5"}`} />
      ) : (
        <CategoryIcon slug={c.slug} kind={c.kind} className={size === "sm" ? "h-3.5 w-3.5 text-brand" : "h-6 w-6 text-brand"} />
      )}
    </span>
  );
}

// One "Category" button in the shop's search row. Tapping it opens the
// categories with their pictures; picking one shows only those products.
// Pictures load with the page, so they are ready before the panel opens.
export default function CategoryPicker({ choices, active, allHref }: { choices: Choice[]; active?: string; allHref: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = choices.find((c) => c.slug === active);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative min-w-0 flex-1 sm:flex-none">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="shop-categories"
        className={`btn btn-ghost h-full w-full justify-between gap-2 !px-4 sm:w-auto ${current ? "!border-brand !text-brand" : ""}`}
      >
        {current ? <Thumb c={current} size="sm" /> : null}
        <span className="truncate">{current ? current.name : "Category"}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div
        id="shop-categories"
        className={`${open ? "block" : "hidden"} card absolute left-0 z-30 mt-2 sm:left-auto sm:right-0 w-[min(34rem,calc(100vw-2rem))] p-3 shadow-lg`}
      >
        <div className="grid max-h-[60vh] grid-cols-3 gap-1 overflow-y-auto sm:grid-cols-4">
          {choices.map((c) => (
            <Link
              key={c.slug}
              href={c.href}
              onClick={() => setOpen(false)}
              aria-current={c.slug === active ? "true" : undefined}
              className={`flex flex-col items-center gap-1.5 rounded-xl p-2 text-center text-xs font-medium leading-tight transition hover:bg-brand-soft hover:text-brand ${c.slug === active ? "bg-brand-soft text-brand" : ""}`}
            >
              <Thumb c={c} size="lg" />
              {c.name}
            </Link>
          ))}
        </div>
        {current && (
          <Link href={allHref} onClick={() => setOpen(false)} className="mt-2 block rounded-lg px-2 py-2 text-center text-sm font-semibold text-brand hover:bg-brand-soft">
            Show all categories
          </Link>
        )}
      </div>
    </div>
  );
}
