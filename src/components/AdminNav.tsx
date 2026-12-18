"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Admin section links. The current section is highlighted.
export default function AdminNav({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === "/admin" || path.startsWith("/admin/orders") : path.startsWith(href));
  return (
    <nav className="-mb-px flex gap-1 overflow-x-auto text-sm font-medium" aria-label="Admin sections">
      {links.map((l) => {
        const on = active(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={on ? "page" : undefined}
            className={`whitespace-nowrap border-b-2 px-3 py-3 transition ${
              on ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
