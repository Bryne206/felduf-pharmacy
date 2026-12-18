import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import type { OrderStatus, Prisma } from "@prisma/client";
import { maybeExpireStaleOrders } from "@/lib/orders";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";

const LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PAID: "Paid",
  PROCESSING: "Preparing",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

const COLORS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "bg-amber-100 text-amber-800",
  PAID: "bg-brand-soft text-brand",
  PROCESSING: "bg-blue-100 text-blue-800",
  OUT_FOR_DELIVERY: "bg-purple-100 text-purple-800",
  DELIVERED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-700",
};

export default async function AdminOrders({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string; error?: string; welcome?: string }>;
}) {
  await requireAdmin();
  await maybeExpireStaleOrders();
  const { status, q: rawQ, page: rawPage, error, welcome } = await searchParams;
  const filter = status && status in LABELS ? (status as OrderStatus) : undefined;
  const q = rawQ?.trim().slice(0, 100) || undefined;
  const page = Math.max(1, Number.parseInt(rawPage ?? "1", 10) || 1);
  const PAGE_SIZE = 50;

  const digits = q?.replace(/\D/g, "") ?? "";
  const where: Prisma.OrderWhereInput = {
    ...(filter && { status: filter }),
    ...(q && {
      OR: [
        { reference: { contains: q, mode: "insensitive" } },
        { customerName: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        ...(digits.length >= 4 ? [{ phone: { contains: digits.slice(-9) } }] : []),
      ],
    }),
  };

  const [orders, total, counts, lowStock] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { zone: true },
    }),
    db.order.count({ where }),
    db.order.groupBy({ by: ["status"], _count: true }),
    db.product.findMany({
      where: { published: true, quoteOnly: false },
      include: { batches: true },
    }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { status: filter, q, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const qs = p.toString();
    return qs ? `/admin?${qs}` : "/admin";
  };
  const countOf = (s: OrderStatus) => counts.find((c) => c.status === s)?._count ?? 0;
  const now = new Date();
  const low = lowStock.filter(
    (p) =>
      p.batches.filter((b) => !b.expiryDate || b.expiryDate > now).reduce((s, b) => s + b.quantity, 0) <= 5,
  );
  const soon = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 90);
  const expiring = lowStock.flatMap((p) =>
    p.batches
      .filter((b) => b.quantity > 0 && b.expiryDate && b.expiryDate > now && b.expiryDate < soon)
      .map((b) => ({ p, b })),
  );

  return (
    <div className="space-y-8">
      {welcome && (
        <p role="status" className="rounded-xl bg-green-50 p-4 text-sm text-green-800">
          Your owner account is ready. Add your team under <Link href="/admin/staff" className="underline">Staff</Link>.
        </p>
      )}
      {error === "owner-only" && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          Only an owner can open that page.
        </p>
      )}
      <form action="/admin" className="flex flex-wrap gap-2">
        {filter && <input type="hidden" name="status" value={filter} />}
        <input
          name="q"
          defaultValue={q}
          placeholder="Search reference, name, phone or email"
          className="input max-w-md flex-1"
          aria-label="Search orders"
        />
        <button className="btn btn-primary">Search</button>
        {q && <Link href={link({ q: undefined })} className="btn btn-ghost">Clear</Link>}
      </form>
      <div className="flex flex-wrap gap-2">
        <Link href={q ? `/admin?q=${encodeURIComponent(q)}` : "/admin"} className={`badge ${!filter ? "bg-ink text-white" : "bg-card border border-line"} !px-4 !py-1.5`}>
          All
        </Link>
        {(Object.keys(LABELS) as OrderStatus[]).map((s) => (
          <Link
            key={s}
            href={link({ status: s, page: undefined })}
            className={`badge !px-4 !py-1.5 ${filter === s ? "bg-ink text-white" : "border border-line bg-card"}`}
          >
            {LABELS[s]} ({countOf(s)})
          </Link>
        ))}
      </div>

      <div className="card overflow-hidden">
        <table className="table-admin table-stack w-full">
          <thead>
            <tr><th>Order</th><th>Customer</th><th>Area</th><th>Total</th><th>Payment</th><th>Status</th></tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td data-label="">
                  <Link href={`/admin/orders/${o.id}`} className="font-semibold text-brand hover:underline">{o.reference}</Link>
                  <div className="text-xs text-muted">{o.createdAt.toLocaleString("en-GB")}</div>
                </td>
                <td data-label="Customer"><div>{o.customerName}<div className="text-xs text-muted">{o.phone}</div></div></td>
                <td data-label="Area">{o.zone.name}</td>
                <td data-label="Total" className="font-medium">{formatMoney(o.totalMinor)}</td>
                <td data-label="Payment">
                  <div>
                  <span className={`badge ${o.paymentStatus === "PAID" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
                    {o.paymentStatus === "PAID" ? "Paid" : "Unpaid"}
                  </span>
                  <div className="text-xs text-muted">{o.paymentMethod.replaceAll("_", " ").toLowerCase()}</div>
                  </div>
                </td>
                <td data-label="Status"><span className={`badge ${COLORS[o.status]}`}>{LABELS[o.status]}</span></td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr><td data-label="" colSpan={6} className="py-10 text-center text-muted">{q || filter ? "No orders match." : "No orders yet."}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <nav className="flex items-center justify-center gap-3 text-sm" aria-label="Pagination">
          {page > 1 && <Link className="btn btn-ghost" href={link({ page: String(page - 1) })}>← Newer</Link>}
          <span className="text-muted">Page {page} of {pages} · {total} orders</span>
          {page < pages && <Link className="btn btn-ghost" href={link({ page: String(page + 1) })}>Older →</Link>}
        </nav>
      )}

      {(low.length > 0 || expiring.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          {low.length > 0 && (
            <div className="card p-5">
              <h2 className="text-lg font-semibold">Low or out of stock</h2>
              <ul className="mt-3 space-y-1 text-sm">
                {low.slice(0, 10).map((p) => (
                  <li key={p.id}><Link href={`/admin/products/${p.id}`} className="hover:text-brand hover:underline">{p.name}</Link></li>
                ))}
              </ul>
            </div>
          )}
          {expiring.length > 0 && (
            <div className="card p-5">
              <h2 className="text-lg font-semibold">Expiring within 90 days</h2>
              <ul className="mt-3 space-y-1 text-sm">
                {expiring.slice(0, 10).map(({ p, b }) => (
                  <li key={b.id}>
                    <Link href={`/admin/products/${p.id}`} className="hover:text-brand hover:underline">{p.name}</Link>{" "}
                    <span className="text-muted">batch {b.batchNo} · {b.expiryDate!.toLocaleDateString("en-GB")} · {b.quantity} left</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
