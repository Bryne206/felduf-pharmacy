import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { leaveAdmin, logout } from "../actions";
import SubmitButton from "@/components/SubmitButton";

export const metadata = { robots: { index: false } };
export const dynamic = "force-dynamic";

const nav = [
  { href: "/admin", label: "Orders" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/quotes", label: "Quotes" },
  { href: "/admin/news", label: "News & promos" },
  { href: "/admin/zones", label: "Delivery zones" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="container-page py-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <nav className="flex flex-wrap gap-1 text-sm font-medium">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-full px-4 py-2 hover:bg-brand-soft">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <form action={leaveAdmin}>
            <SubmitButton className="btn btn-ghost !py-1.5">← Back to website</SubmitButton>
          </form>
          <form action={logout}>
            <SubmitButton className="btn btn-ghost !py-1.5">Sign out</SubmitButton>
          </form>
        </div>
      </div>
      {children}
    </div>
  );
}
