import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { IDLE_SECONDS } from "@/lib/session";
import { leaveAdmin, logout } from "../actions";
import SubmitButton from "@/components/SubmitButton";
import AdminSession from "@/components/AdminSession";
import AdminNav, { AdminMobileNav, type AdminGroup } from "@/components/AdminNav";
import ThemeToggle from "@/components/ThemeToggle";
import Avatar from "@/components/staff/Avatar";

export const metadata = { robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin();
  const owner = me.role === "OWNER";

  // Small counts beside the links, so staff see what needs them without opening each page.
  const [toPrepare, newQuotes] = await Promise.all([
    db.order.count({ where: { status: { in: ["PAID", "PROCESSING"] } } }).catch(() => 0),
    db.quoteRequest.count({ where: { status: "NEW" } }).catch(() => 0),
  ]);

  const groups: AdminGroup[] = [
    {
      title: "Sales",
      links: [
        { href: "/admin", label: "Orders", icon: "orders", badge: toPrepare },
        { href: "/admin/quotes", label: "Quotes", icon: "quotes", badge: newQuotes },
        { href: "/admin/customers", label: "Customers", icon: "customers" },
        ...(owner ? [{ href: "/admin/analytics", label: "Analytics", icon: "analytics" }] : []),
      ],
    },
    {
      title: "Catalogue",
      links: [
        { href: "/admin/products", label: "Products", icon: "products" },
        { href: "/admin/categories", label: "Categories", icon: "categories" },
      ],
    },
    {
      title: "Website",
      links: [
        { href: "/admin/news", label: "News & promos", icon: "news" },
        { href: "/admin/zones", label: "Delivery zones", icon: "zones" },
        { href: "/admin/about", label: "About us", icon: "about" },
      ],
    },
    ...(owner
      ? [
          {
            title: "Team",
            links: [
              { href: "/admin/staff", label: "Staff", icon: "staff" },
              { href: "/admin/activity", label: "Activity", icon: "activity" },
              { href: "/admin/data", label: "Data", icon: "data" },
            ],
          },
        ]
      : []),
  ];

  const account = (
    <div className="space-y-1 text-sm">
      <div className="flex items-center gap-3 px-2 py-1.5">
        <Avatar name={me.name} avatarKey={me.avatarKey} className="h-9 w-9 text-sm" />
        <div className="min-w-0">
          <div className="truncate font-semibold">{me.name}</div>
          <div className="truncate text-xs text-muted">{owner ? "Owner" : "Staff"}</div>
        </div>
      </div>
      <Link href="/admin/account" className="block rounded-lg px-3 py-1.5 text-ink/80 hover:bg-paper hover:text-ink">My account</Link>
      <form action={leaveAdmin}>
        <SubmitButton className="w-full rounded-lg px-3 py-1.5 text-left text-ink/80 hover:bg-paper hover:text-ink">Back to website</SubmitButton>
      </form>
      <form action={logout}>
        <SubmitButton className="w-full rounded-lg px-3 py-1.5 text-left text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10">Sign out</SubmitButton>
      </form>
    </div>
  );

  return (
    <div className="admin-shell min-h-screen lg:grid lg:grid-cols-[15rem_1fr]">
      <AdminSession idleSeconds={IDLE_SECONDS} />
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-line bg-card lg:flex">
        <div className="flex items-center justify-between gap-2 px-4 pb-3 pt-4">
          <Link href="/admin" className="flex items-center gap-2" aria-label="Admin home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/felduf-logo-sm.webp" alt="" width={275} height={240} className="h-9 w-auto" />
            <span className="text-sm font-semibold leading-tight">Felduf<br /><span className="font-normal text-muted">Admin</span></span>
          </Link>
          <ThemeToggle />
        </div>
        <div className="flex-1 overflow-y-auto px-2 py-2">
          <AdminNav groups={groups} />
        </div>
        <div className="border-t border-line p-2">{account}</div>
      </aside>

      <div className="min-w-0">
        {/* Top bar (phones and tablets) */}
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-2 border-b border-line bg-card px-3 lg:hidden">
          <AdminMobileNav groups={groups} footer={account} />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/admin/account" aria-label="My account">
              <Avatar name={me.name} avatarKey={me.avatarKey} className="h-8 w-8 text-xs" />
            </Link>
          </div>
        </header>
        <main className="admin-main mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:px-8 lg:py-7">{children}</main>
      </div>
    </div>
  );
}
