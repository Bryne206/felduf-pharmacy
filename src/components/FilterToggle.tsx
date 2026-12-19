"use client";

import { useEffect, useRef, useState } from "react";

// "Filters" button that opens a small panel under it, on phones and desktop alike.
// Closes on Escape or a tap outside. The panel sits inside the shop's GET form,
// so the filters still work without JavaScript once it is open.
export default function FilterToggle({
  activeCount,
  children,
}: {
  activeCount: number;
  children: React.ReactNode;
}) {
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

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="shop-filters"
        className="btn btn-ghost h-full gap-2 !px-4"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-4 w-4" aria-hidden>
          <path d="M4 6h16M7 12h10M10 18h4" />
        </svg>
        <span>Filters</span>
        {activeCount > 0 && (
          <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-white">{activeCount}</span>
        )}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div
        id="shop-filters"
        className={`${open ? "block" : "hidden"} card absolute right-0 z-30 mt-2 w-[min(20rem,calc(100vw-2rem))] p-4 shadow-lg`}
      >
        {children}
      </div>
    </div>
  );
}
