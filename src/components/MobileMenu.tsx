"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ThemeToggle from "./ThemeToggle";
import type { NavCategory } from "@/lib/nav";

// Phone menu. The three bars turn into an X, and the panel fades and slides
// down. Closes after a link is tapped, on Escape, and when tapping outside.
export default function MobileMenu({
  links,
  categories = [],
}: {
  links: { href: string; label: string }[];
  categories?: NavCategory[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const bar = "absolute left-0 block h-0.5 w-5 rounded-full bg-current transition-all duration-300 ease-out motion-reduce:transition-none";

  return (
    <div ref={ref} className="relative md:hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="btn btn-ghost !px-3"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-menu"
      >
        <span className="relative block h-5 w-5" aria-hidden>
          <span className={`${bar} ${open ? "top-[9px] rotate-45" : "top-[3px]"}`} />
          <span className={`${bar} top-[9px] ${open ? "scale-x-0 opacity-0" : ""}`} />
          <span className={`${bar} ${open ? "top-[9px] -rotate-45" : "top-[15px]"}`} />
        </span>
      </button>

      <div
        id="mobile-menu"
        className={`card absolute right-0 mt-2 w-60 origin-top-right p-2 transition-all duration-200 ease-out motion-reduce:transition-none ${
          open ? "visible translate-y-0 scale-100 opacity-100" : "invisible -translate-y-2 scale-95 opacity-0"
        }`}
      >
        {links.map((l, i) => (
          <Link
            key={l.href}
            href={l.href}
            onClick={() => setOpen(false)}
            tabIndex={open ? 0 : -1}
            style={{ transitionDelay: open ? `${40 + i * 30}ms` : "0ms" }}
            className={`block rounded-lg px-3 py-2 text-sm font-medium transition-[opacity,transform] duration-200 hover:bg-brand-soft motion-reduce:transition-none ${
              open ? "translate-x-0 opacity-100" : "translate-x-2 opacity-0"
            }`}
          >
            {l.label}
          </Link>
        ))}
        {categories.length > 0 && (
          <>
            <div className="my-1 border-t border-line" />
            <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted">Categories</p>
            <div className="max-h-56 overflow-y-auto">
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/shop?category=${c.slug}`}
                  onClick={() => setOpen(false)}
                  tabIndex={open ? 0 : -1}
                  className="block rounded-lg px-3 py-1.5 text-sm hover:bg-brand-soft"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </>
        )}
        <div className="my-1 border-t border-line" />
        <ThemeToggle variant="row" />
      </div>
    </div>
  );
}
