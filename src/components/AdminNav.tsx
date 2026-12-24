"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export type AdminLink = { href: string; label: string; icon: string; badge?: number };
export type AdminGroup = { title: string; links: AdminLink[] };

// Small line icons, drawn here so the sidebar needs no icon library.
const ICONS: Record<string, React.ReactNode> = {
  orders: <path d="M6 3h12l1 4H5zM5 7h14v13H5zM9 11h6" />,
  analytics: <path d="M4 20h16M7 16v-5M12 16V5M17 16V9" />,
  quotes: <path d="M5 4h14v12H8l-3 3zM9 9h6M9 12h4" />,
  products: <path d="M12 3 4 7v10l8 4 8-4V7zM4 7l8 4 8-4M12 11v10" />,
  categories: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />,
  news: <path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5" />,
  zones: <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />,
  about: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01" />,
  staff: <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c1-4 4-6 7-6s6 2 7 6M16 3.5a4 4 0 0 1 0 7M18 15c2 .8 3.4 2.8 4 6" />,
  activity: <path d="M3 12h4l3-8 4 16 3-8h4" />,
  data: <path d="M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />,
  customers: <path d="M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />,
};

export function NavIcon({ name, className = "h-[18px] w-[18px]" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {ICONS[name] ?? ICONS.about}
    </svg>
  );
}

function useActive() {
  const path = usePathname();
  return (href: string) =>
    href === "/admin" ? path === "/admin" || path.startsWith("/admin/orders") : path === href || path.startsWith(href + "/");
}

function Links({ groups, onPick }: { groups: AdminGroup[]; onPick?: () => void }) {
  const active = useActive();
  return (
    <nav className="space-y-5 text-sm" aria-label="Admin sections">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted/80">{g.title}</p>
          <ul className="space-y-0.5">
            {g.links.map((l) => {
              const on = active(l.href);
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={onPick}
                    aria-current={on ? "page" : undefined}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 transition ${
                      on ? "bg-brand-soft font-semibold text-brand" : "text-ink/80 hover:bg-paper hover:text-ink"
                    }`}
                  >
                    <NavIcon name={l.icon} />
                    <span className="flex-1">{l.label}</span>
                    {!!l.badge && (
                      <span className={`min-w-5 rounded-full px-1.5 text-center text-xs font-semibold leading-5 ${on ? "bg-brand text-white" : "bg-line text-ink"}`}>
                        {l.badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

// Desktop: the list sits in the sidebar.
export default function AdminNav({ groups }: { groups: AdminGroup[] }) {
  return <Links groups={groups} />;
}

// Phones: a button in the top bar opens the same list as a panel from the left.
export function AdminMobileNav({ groups, footer }: { groups: AdminGroup[]; footer?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold" aria-label="Open menu" aria-expanded={open}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5" aria-hidden><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/felduf-logo-sm.webp" alt="" width={275} height={240} className="h-8 w-auto" />
        <span>Admin</span>
      </button>
      <div className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
        <div onClick={() => setOpen(false)} className={`absolute inset-0 bg-black/40 transition-opacity ${open ? "opacity-100" : "opacity-0"}`} />
        <div className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-line bg-card p-4 shadow-xl transition-transform duration-200 ${open ? "translate-x-0" : "-translate-x-full"}`}>
          <Links groups={groups} onPick={() => setOpen(false)} />
          {footer && <div className="mt-auto border-t border-line pt-4">{footer}</div>}
        </div>
      </div>
    </>
  );
}
