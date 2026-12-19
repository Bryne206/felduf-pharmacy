"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { NavCategory } from "@/lib/nav";

// "All categories" button in the header's second row. Opens a list of every
// category, grouped into medicines and equipment.
export default function CategoryMenu({ categories }: { categories: NavCategory[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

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

  const groups = [
    { title: "Medicines & wellness", items: categories.filter((c) => c.kind === "MEDICINE"), all: "/shop?kind=MEDICINE" },
    { title: "Medical equipment", items: categories.filter((c) => c.kind === "EQUIPMENT"), all: "/shop?kind=EQUIPMENT" },
  ].filter((g) => g.items.length > 0);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="category-menu"
        className="flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-ink transition hover:text-brand"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-4 w-4" aria-hidden>
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
        All categories
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div
        id="category-menu"
        className={`${open ? "block" : "hidden"} card absolute left-0 z-50 mt-2 grid w-[34rem] max-w-[calc(100vw-2rem)] gap-6 p-5 shadow-xl sm:grid-cols-2`}
      >
        {groups.map((g) => (
          <div key={g.title}>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{g.title}</p>
            <ul className="mt-2 space-y-0.5">
              {g.items.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/shop?category=${c.slug}`}
                    onClick={() => setOpen(false)}
                    className="block rounded-lg px-2 py-1.5 text-sm hover:bg-brand-soft hover:text-brand"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={g.all} onClick={() => setOpen(false)} className="block px-2 py-1.5 text-sm font-semibold text-brand hover:underline">
                  See all →
                </Link>
              </li>
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
