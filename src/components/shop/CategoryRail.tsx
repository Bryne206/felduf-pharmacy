"use client";

import Link from "next/link";
import { useRef } from "react";
import type { NavCategory } from "@/lib/nav";
import { useAutoScroll } from "./useAutoScroll";
import CategoryIcon from "./CategoryIcon";

// Round category tiles in a row that scrolls sideways. Arrows on wider screens,
// swipe on phones. Moves along by itself until someone touches it. Each tile
// shows the picture uploaded in admin, else a product photo, else a drawing.
// Pictures load straight away (not lazily): tiles off to the side of the row
// would otherwise only start loading as the row scrolls to them, and pop in late.
export default function CategoryRail({ categories }: { categories: NavCategory[] }) {
  const rail = useRef<HTMLDivElement>(null);
  // Loops endlessly: the tiles are drawn twice once they don't all fit.
  const { loop, step: move } = useAutoScroll(rail, { every: 3000, count: categories.length });
  const tiles = loop ? [...categories, ...categories] : categories;

  const arrow =
    "absolute top-[3.25rem] sm:top-[4.25rem] z-10 hidden h-10 w-10 place-items-center rounded-full border border-line bg-card text-ink shadow-md transition hover:text-brand sm:grid";

  return (
    <div className="relative">
      <button type="button" onClick={() => move(-1)} className={`${arrow} -left-3`} aria-label="Previous categories">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5" aria-hidden><path d="m15 6-6 6 6 6" /></svg>
      </button>
      <div
        ref={rail}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-2 [scrollbar-width:none] sm:gap-6 [&::-webkit-scrollbar]:hidden"
      >
        {tiles.map((c, i) => (
          <Link
            key={`${c.id}-${i}`}
            href={`/shop?category=${c.slug}`}
            // The second copy is only there for the loop: hidden from screen readers and Tab.
            aria-hidden={i >= categories.length || undefined}
            tabIndex={i >= categories.length ? -1 : undefined}
            className="group flex w-24 shrink-0 snap-start flex-col items-center text-center sm:w-36"
          >
            <span
              className={`grid h-24 w-24 place-items-center overflow-hidden rounded-full bg-white shadow-sm ring-1 ring-line transition group-hover:-translate-y-0.5 group-hover:shadow-md group-hover:ring-2 group-hover:ring-brand sm:h-36 sm:w-36 ${c.image && !c.uploaded ? "p-3 sm:p-5" : ""}`}
            >
              {c.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={c.image}
                  alt=""
                  loading="eager" decoding="async"
                  className={`h-full w-full ${c.uploaded ? "object-cover" : "object-contain"}`}
                />
              ) : (
                <CategoryIcon slug={c.slug} kind={c.kind} className="h-10 w-10 text-brand/70 sm:h-12 sm:w-12" />
              )}
            </span>
            <span className="mt-2.5 text-sm font-semibold leading-tight group-hover:text-brand sm:text-base">{c.name}</span>
          </Link>
        ))}
      </div>
      <button type="button" onClick={() => move(1)} className={`${arrow} -right-3`} aria-label="More categories">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5" aria-hidden><path d="m9 6 6 6-6 6" /></svg>
      </button>
    </div>
  );
}
