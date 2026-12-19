import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { leaveAdmin, logout } from "../actions";
import SubmitButton from "@/components/SubmitButton";
import AdminNav from "@/components/AdminNav";
import ThemeToggle from "@/components/ThemeToggle";
import Avatar from "@/components/staff/Avatar";

export const metadata = { robots: { index: false } };
export const dynamic = "force-dynamic";

const nav = [
  { href: "/admin", label: "Orders" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/quotes", label: "Quotes" },
  { href: "/admin/news", label: "News & promos" },
  { href: "/admin/zones", label: "Delivery zones" },
  { href: "/admin/about", label: "About us" },
];

const ownerNav = [
  { href: "/admin/staff", label: "Staff" },
  { href: "/admin/activity", label: "Activity" },
  { href: "/admin/data", label: "Data" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin();
  const links = me.role === "OWNER" ? [...nav, ...ownerNav] : nav;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-card/95 backdrop-blur">
        <div className="container-page flex items-center gap-4">
          <Link href="/admin" className="flex shrink-0 items-center gap-2 py-2" aria-label="Admin home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/felduf-logo.webp" alt="" className="h-10 w-auto" />
            <span className="hidden font-display font-semibold sm:inline">Admin</span>
          </Link>
          <div className="hidden min-w-0 flex-1 md:block">
            <AdminNav links={links} />
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <details className="relative shrink-0">
            <summary className="cursor-pointer list-none rounded-full" aria-label="Account menu" title={me.email}>
              <Avatar name={me.name} avatarKey={me.avatarKey} className="h-9 w-9 text-sm" />
            </summary>
            <div className="card absolute right-0 mt-2 w-60 p-2 text-sm">
              <div className="flex items-center gap-3 px-3 py-2">
                <Avatar name={me.name} avatarKey={me.avatarKey} className="h-10 w-10 text-sm" />
                <div className="min-w-0">
                <div className="font-semibold">{me.name}</div>
                <div className="truncate text-xs text-muted">{me.email} · {me.role === "OWNER" ? "Owner" : "Staff"}</div>
                </div>
              </div>
              <Link href="/admin/account" className="block rounded-lg px-3 py-2 hover:bg-brand-soft">My account</Link>
              <form action={leaveAdmin}>
                <SubmitButton className="w-full rounded-lg px-3 py-2 text-left hover:bg-brand-soft">Back to website</SubmitButton>
              </form>
              <form action={logout}>
                <SubmitButton className="w-full rounded-lg px-3 py-2 text-left text-red-700 hover:bg-red-50">Sign out</SubmitButton>
              </form>
            </div>
          </details>
          </div>
        </div>
        <div className="container-page md:hidden">
          <AdminNav links={links} />
        </div>
      </header>
      <div className="container-page py-8">{children}</div>
    </>
  );
}
