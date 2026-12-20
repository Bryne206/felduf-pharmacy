"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import CategoryIcon from "./CategoryIcon";

type Pill = {
  slug: string;
  name: string;
  kind: "MEDICINE" | "EQUIPMENT";
  image: string | null;
  uploaded: boolean;
  href: string;
};

// The shop's category buttons, always in view above the products. One swipeable
// row on phones, wrapped onto as many lines as needed on wider screens. The
// chosen one is scrolled into view so it isn't hidden off the edge.
export default function CategoryPills({ pills, active, allHref }: { pills: Pill[]; active?: string; allHref: string }) {
  const row = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = row.current;
    const on = el?.querySelector<HTMLElement>("[aria-current='true']");
    if (!el || !on || el.scrollWidth <= el.clientWidth) return;
    el.scrollLeft = on.offsetLeft - el.clientWidth / 2 + on.offsetWidth / 2;
  }, [active]);

  const base =
    "flex shrink-0 items-center gap-2 rounded-full border py-1.5 text-sm font-medium transition whitespace-nowrap";
  const look = (on: boolean) =>
    on ? "border-brand bg-brand text-white" : "border-line bg-card text-ink hover:border-brand hover:text-brand";

  return (
    <nav aria-label="Categories" className="-mx-4 sm:mx-0">
      <div
        ref={row}
        className="flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        <Link href={allHref} aria-current={!active ? "true" : undefined} className={`${base} ${look(!active)} px-4`}>
          All
        </Link>
        {pills.map((p) => {
          const on = p.slug === active;
          return (
            <Link key={p.slug} href={p.href} aria-current={on ? "true" : undefined} className={`${base} ${look(on)} pl-1.5 pr-4`}>
              <span className="grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-full bg-white">
                {p.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image} alt="" loading="lazy" className={`h-full w-full ${p.uploaded ? "object-cover" : "object-contain p-0.5"}`} />
                ) : (
                  <CategoryIcon slug={p.slug} kind={p.kind} className="h-4 w-4 text-brand" />
                )}
              </span>
              {p.name}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
