"use client";

import { useRef } from "react";
import { useAutoScroll } from "./useAutoScroll";

// A row of cards that scrolls sideways on phones (swipe, with snap points) and
// becomes a normal grid from `gridFrom` up. With `auto`, it also moves along by itself.
export default function Rail({
  children,
  auto = false,
  every,
  itemClass = "w-[46%] sm:w-[31%]",
  gridClass = "md:grid md:grid-cols-4 md:gap-4",
  label,
  maxOnGrid,
}: {
  children: React.ReactNode[];
  auto?: boolean;
  every?: number;
  itemClass?: string;
  gridClass?: string;
  label: string;
  maxOnGrid?: number; // on the grid (desktop), show only this many
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Auto rows loop endlessly: on phones, where they scroll, the cards are drawn
  // twice (the grid on bigger screens never overflows, so it shows them once).
  const { loop } = useAutoScroll(ref, { enabled: auto, every, count: auto ? children.length : 0 });
  const items = loop ? [...children, ...children] : children;
  return (
    <div
      ref={ref}
      role="region"
      aria-label={label}
      className={`-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 [&::-webkit-scrollbar]:hidden md:mx-0 md:overflow-visible md:px-0 md:pb-0 ${gridClass}`}
    >
      {items.map((child, i) => (
        <div
          key={i}
          aria-hidden={i >= children.length || undefined}
          className={`flex shrink-0 snap-start md:w-auto [&>*]:w-full ${itemClass} ${(maxOnGrid !== undefined && i >= maxOnGrid) || i >= children.length ? "md:hidden" : ""}`}
        >
          {child}
        </div>
      ))}
    </div>
  );
}
