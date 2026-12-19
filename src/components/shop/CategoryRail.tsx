"use client";

import Link from "next/link";
import { useRef } from "react";
import type { NavCategory } from "@/lib/nav";
import { useAutoScroll } from "./useAutoScroll";
import { EquipmentIcon, PillIcon } from "../Icons";

// Round category tiles in a row that scrolls sideways. Arrows on wider screens,
// swipe on phones. Moves along by itself until someone touches it. Each tile uses a photo of a product from that category.
export default function CategoryRail({ categories }: { categories: NavCategory[] }) {
  const rail = useRef<HTMLDivElement>(null);
  useAutoScroll(rail, { every: 3000 });
  const move = (dir: 1 | -1) =>
    rail.current?.scrollBy({ left: dir * rail.current.clientWidth * 0.8, behavior: "smooth" });

  const arrow =
    "absolute top-[3.25rem] z-10 hidden h-10 w-10 place-items-center rounded-full border border-line bg-card text-ink shadow-md transition hover:text-brand sm:grid";

  return (
    <div className="relative">
      <button type="button" onClick={() => move(-1)} className={`${arrow} -left-3`} aria-label="Previous categories">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5" aria-hidden><path d="m15 6-6 6 6 6" /></svg>
      </button>
      <div
        ref={rail}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pb-2 [scrollbar-width:none] sm:gap-6 [&::-webkit-scrollbar]:hidden"
      >
        {categories.map((c) => {
          const Icon = c.kind === "EQUIPMENT" ? EquipmentIcon : PillIcon;
          return (
            <Link
              key={c.id}
              href={`/shop?category=${c.slug}`}
              className="group flex w-24 shrink-0 snap-start flex-col items-center text-center sm:w-32"
            >
              <span className="grid h-24 w-24 place-items-center overflow-hidden rounded-full border border-line bg-white p-3 shadow-sm transition group-hover:-translate-y-0.5 group-hover:border-brand group-hover:shadow-md sm:h-32 sm:w-32 sm:p-4">
                {c.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.image} alt="" loading="lazy" className="h-full w-full rounded-full object-contain" />
                ) : (
                  <Icon className="h-10 w-10 text-brand/70" />
                )}
              </span>
              <span className="mt-2 text-sm font-semibold leading-tight group-hover:text-brand">{c.name}</span>
            </Link>
          );
        })}
      </div>
      <button type="button" onClick={() => move(1)} className={`${arrow} -right-3`} aria-label="More categories">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5" aria-hidden><path d="m9 6 6 6-6 6" /></svg>
      </button>
    </div>
  );
}
