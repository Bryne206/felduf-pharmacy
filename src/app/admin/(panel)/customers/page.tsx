import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import Avatar from "@/components/staff/Avatar";

export const metadata = { title: "Customers" };

const PAGE_SIZE = 30;
const date = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 100) || undefined;
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const digits = q?.replace(/\D/g, "") ?? "";

  const where: Prisma.CustomerWhereInput = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
          ...(digits.length >= 4 ? [{ phone: { contains: digits.slice(-7) } }] : []),
        ],
      }
    : {};

  const [customers, total, newThisWeek] = await Promise.all([
    db.customer.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatarKey: true,
        createdAt: true,
        lastLoginAt: true,
        _count: { select: { orders: true } },
      },
    }),
    db.customer.count({ where }),
    db.customer.count({ where: { createdAt: { gte: new Date(Date.now() - 7 * 86_400_000) } } }),
  ]);

  // Money counts only confirmed payments.
  const spent = customers.length
    ? await db.order.groupBy({
        by: ["customerId"],
        where: { customerId: { in: customers.map((c) => c.id) }, paymentStatus: "PAID" },
        _sum: { totalMinor: true },
      })
    : [];
  const spentBy = new Map(spent.map((s) => [s.customerId, s._sum.totalMinor ?? 0]));

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/admin/customers?${qs}` : "/admin/customers";
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Customers</h1>
          <p className="mt-0.5 text-sm text-muted">
            {q ? `${total} found` : `${total} account${total === 1 ? "" : "s"}, ${newThisWeek} new this week`}
          </p>
        </div>
        <form action="/admin/customers" className="flex w-full gap-2 sm:w-auto">
          <input name="q" type="search" defaultValue={q} placeholder="Name, email or phone" className="input sm:w-72" aria-label="Search customers" />
          <button className="btn btn-ghost hidden sm:inline-flex">Search</button>
        </form>
      </div>
      {q && (
        <Link href="/admin/customers" className="inline-block text-sm text-brand hover:underline">Clear search</Link>
      )}

      {customers.length === 0 ? (
        <div className="card p-10 text-center text-sm text-muted">
          {q ? "No customers match that search." : "No customer accounts yet."}
        </div>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {customers.map((c) => (
            <li key={c.id}>
              <Link
                href={`/admin/customers/${c.id}`}
                className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 px-4 py-2.5 transition hover:bg-brand-soft/40 sm:grid-cols-[minmax(0,1fr)_9rem_6rem_7rem]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={c.name} avatarKey={c.avatarKey} className="h-9 w-9 text-xs" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{c.name}</div>
                    <div className="truncate text-xs text-muted">{c.email}</div>
                  </div>
                </div>
                <div className="hidden truncate text-sm text-muted sm:block">{c.phone}</div>
                <div className="text-right text-sm sm:text-left">
                  <div className="font-medium">{c._count.orders} order{c._count.orders === 1 ? "" : "s"}</div>
                  <div className="text-xs text-muted">{formatMoney(spentBy.get(c.id) ?? 0)}</div>
                </div>
                <div className="hidden text-right text-xs text-muted sm:block">
                  <div>Joined {date(c.createdAt)}</div>
                  {c.lastLoginAt && <div>Seen {date(c.lastLoginAt)}</div>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav className="flex items-center justify-center gap-3 text-sm" aria-label="Pagination">
          {page > 1 && <Link className="btn btn-ghost" href={link(page - 1)}>Newer</Link>}
          <span className="text-muted">Page {page} of {pages}</span>
          {page < pages && <Link className="btn btn-ghost" href={link(page + 1)}>Older</Link>}
        </nav>
      )}
    </div>
  );
}
