"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { MenuIcon } from "./Icons";

// Works without JavaScript (a plain <details>), and with JavaScript it also
// closes after a link is tapped, on Escape, and when tapping outside.
export default function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    ref.current?.removeAttribute("open");
  }, [pathname]);

  useEffect(() => {
    const close = (e: Event) => {
      const el = ref.current;
      if (!el?.open) return;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !el.contains(e.target as Node)) {
        el.removeAttribute("open");
      }
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, []);

  return (
    <details ref={ref} className="relative md:hidden">
      <summary className="btn btn-ghost cursor-pointer list-none !px-3" aria-label="Menu">
        <MenuIcon className="h-5 w-5" />
      </summary>
      <div className="card absolute right-0 mt-2 w-52 p-2">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            onClick={() => ref.current?.removeAttribute("open")}
            className="block rounded-lg px-3 py-2 text-sm font-medium hover:bg-brand-soft"
          >
            {l.label}
          </Link>
        ))}
      </div>
    </details>
  );
}
