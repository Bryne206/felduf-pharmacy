import Link from "next/link";
import AutoRefresh from "@/components/AutoRefresh";
import type { OrderStatus, Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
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

const DOT: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "bg-amber-400",
  PAID: "bg-brand",
  PROCESSING: "bg-blue-500",
  OUT_FOR_DELIVERY: "bg-purple-500",
  DELIVERED: "bg-green-500",
  CANCELLED: "bg-slate-300",
};

// The tabs along the top. "Active" (the default) hides finished orders.
const VIEWS = {
  active: { label: "Active", statuses: ["PENDING_PAYMENT", "PAID", "PROCESSING", "OUT_FOR_DELIVERY"] },
  todo: { label: "To prepare", statuses: ["PAID", "PROCESSING"] },
  unpaid: { label: "Awaiting payment", statuses: ["PENDING_PAYMENT"] },
  delivery: { label: "Out for delivery", statuses: ["OUT_FOR_DELIVERY"] },
  done: { label: "Delivered", statuses: ["DELIVERED"] },
  cancelled: { label: "Cancelled", statuses: ["CANCELLED"] },
  paid: { label: "Paid today", statuses: null },
  all: { label: "All", statuses: null },
} satisfies Record<string, { label: string; statuses: OrderStatus[] | null }>;
type View = keyof typeof VIEWS;

const PAGE_SIZE = 25;

function ago(d: Date, now: Date) {
  const m = Math.round((now.getTime() - d.getTime()) / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  if (days < 7) return `${days} d ago`;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export default async function AdminOrders({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; q?: string; page?: string; error?: string; welcome?: string }>;
}) {
  await requireAdmin();
  await maybeExpireStaleOrders();
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 100) || undefined;
  // Searching looks through every order, not only the current tab.
  const view: View = q ? "all" : sp.view && sp.view in VIEWS ? (sp.view as View) : "active";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const statuses = VIEWS[view].statuses as OrderStatus[] | null;

  const digits = q?.replace(/\D/g, "") ?? "";
  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  // Money counts only when the payment itself is confirmed: Paystack said
  // "success" (webhook, callback or a check), or staff confirmed a bank
  // transfer. Changing an order's status never changes these figures.
  const paidToday: Prisma.OrderWhereInput = { paymentStatus: "PAID", paidAt: { gte: startOfDay } };

  const where: Prisma.OrderWhereInput = {
    ...(statuses && { status: { in: statuses } }),
    ...(view === "paid" && paidToday),
    ...(q && {
      OR: [
        { reference: { contains: q, mode: "insensitive" } },
        { customerName: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        ...(digits.length >= 4 ? [{ phone: { contains: digits.slice(-9) } }] : []),
      ],
    }),
  };

  const [orders, total, counts, today, products] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { zone: true, _count: { select: { items: true } } },
    }),
    db.order.count({ where }),
    db.order.groupBy({ by: ["status"], _count: true }),
    db.order.groupBy({
      by: ["paymentMethod"],
      where: paidToday,
      _sum: { totalMinor: true },
      _count: true,
    }),
    db.product.findMany({
      where: { published: true, quoteOnly: false },
      select: { id: true, name: true, batches: { select: { id: true, batchNo: true, quantity: true, expiryDate: true } } },
    }),
  ]);

  const countOf = (s: OrderStatus) => counts.find((c) => c.status === s)?._count ?? 0;
  const viewCount = (v: View) => {
    const st = VIEWS[v].statuses as OrderStatus[] | null;
    return st ? st.reduce((n, s) => n + countOf(s), 0) : counts.reduce((n, c) => n + c._count, 0);
  };
  const paidBy = (m: string) => today.find((t) => t.paymentMethod === m);
  const paidSum = today.reduce((n, t) => n + (t._sum.totalMinor ?? 0), 0);
  const paidCount = today.reduce((n, t) => n + t._count, 0);
  const online = paidBy("PAYSTACK")?._sum.totalMinor ?? 0;
  const manual = paidSum - online;
  const paidSub = [
    `${paidCount} payment${paidCount === 1 ? "" : "s"}`,
    manual > 0 ? `${formatMoney(online)} Paystack, ${formatMoney(manual)} confirmed by staff` : null,
  ].filter(Boolean).join(" · ");

  const low = products.filter(
    (p) => p.batches.filter((b) => !b.expiryDate || b.expiryDate > now).reduce((s, b) => s + b.quantity, 0) <= 5,
  );
  const soon = new Date(now.getTime() + 90 * 86_400_000);
  const expiring = products.flatMap((p) =>
    p.batches
      .filter((b) => b.quantity > 0 && b.expiryDate && b.expiryDate > now && b.expiryDate < soon)
      .map((b) => ({ p, b })),
  );

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged: Record<string, string | undefined> = { view: view === "active" ? undefined : view, q, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const qs = p.toString();
    return qs ? `/admin?${qs}` : "/admin";
  };

  const tiles = [
    { label: "To prepare", value: viewCount("todo"), href: "/admin?view=todo", tone: "text-blue-700" },
    { label: "Awaiting payment", value: viewCount("unpaid"), href: "/admin?view=unpaid", tone: "text-amber-700" },
    { label: "Out for delivery", value: viewCount("delivery"), href: "/admin?view=delivery", tone: "text-purple-700" },
    { label: "Paid today", value: formatMoney(paidSum), sub: paidSub, href: "/admin?view=paid", tone: "text-ink" },
  ];

  return (
    <div className="space-y-6">
      <AutoRefresh seconds={60} />
      {sp.welcome && (
        <p role="status" className="rounded-xl bg-green-50 p-4 text-sm text-green-800">
          Your owner account is ready. Add your team under <Link href="/admin/staff" className="underline">Staff</Link>.
        </p>
      )}
      {sp.error === "owner-only" && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">Only an owner can open that page.</p>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-semibold">Orders</h1>
        <form action="/admin" className="flex w-full gap-2 sm:w-auto">
          <input
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Reference, name, phone or email"
            className="input sm:w-80"
            aria-label="Search orders"
          />
          <button className="btn btn-primary">Search</button>
        </form>
      </div>

      {/* At a glance */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => {
          const body = (
            <>
              <div className="text-xs font-medium uppercase tracking-wide text-muted">{t.label}</div>
              <div className={`mt-1 text-2xl font-semibold ${t.tone}`}>{t.value}</div>
              {t.sub && <div className="text-xs text-muted">{t.sub}</div>}
            </>
          );
          return t.href ? (
            <Link key={t.label} href={t.href} className="card p-4 transition hover:border-brand">
              {body}
            </Link>
          ) : (
            <div key={t.label} className="card p-4">{body}</div>
          );
        })}
      </div>

      {/* Tabs */}
      {q ? (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span>
            {total} result{total === 1 ? "" : "s"} for <b>&ldquo;{q}&rdquo;</b>
          </span>
          <Link href="/admin" className="text-brand underline">Clear search</Link>
        </div>
      ) : (
        <nav className="-mx-1 flex gap-1 overflow-x-auto border-b border-line px-1 text-sm" aria-label="Order views">
          {(Object.keys(VIEWS) as View[]).map((v) => {
            const on = v === view;
            return (
              <Link
                key={v}
                href={v === "active" ? "/admin" : `/admin?view=${v}`}
                aria-current={on ? "page" : undefined}
                className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 font-medium transition ${
                  on ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {VIEWS[v].label}
                <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-xs ${on ? "bg-brand-soft" : "bg-line/60"}`}>
                  {v === "paid" ? paidCount : viewCount(v)}
                </span>
              </Link>
            );
          })}
        </nav>
      )}

      {/* List */}
      {orders.length === 0 ? (
        <div className="card p-12 text-center text-muted">
          {q ? "No orders match that search." : view === "active" ? "Nothing waiting. All caught up." : "No orders here."}
        </div>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {orders.map((o) => (
            <li key={o.id}>
              <Link
                href={`/admin/orders/${o.id}`}
                className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 px-4 py-3 transition hover:bg-brand-soft/40 sm:grid-cols-[minmax(0,1fr)_12rem_8rem_10rem]"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold">{o.customerName}</div>
                  <div className="truncate text-xs text-muted">
                    <span className="font-mono">{o.reference}</span> · {ago(o.createdAt, now)} · {o._count.items} item{o._count.items === 1 ? "" : "s"}
                  </div>
                </div>
                <div className="hidden min-w-0 text-sm text-muted sm:block">
                  <div className="truncate">{o.zone.name}</div>
                  <div className="truncate text-xs">{o.paymentMethod.replaceAll("_", " ").toLowerCase()}</div>
                </div>
                <div className="text-right font-semibold sm:order-none">
                  {formatMoney(o.totalMinor)}
                  <div className={`text-xs font-normal ${o.paymentStatus === "PAID" ? "text-green-700" : "text-amber-700"}`}>
                    {o.paymentStatus === "PAID" ? "Paid" : "Unpaid"}
                  </div>
                </div>
                <div className="col-span-2 flex items-center gap-2 text-sm sm:col-span-1">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[o.status]}`} aria-hidden />
                  {LABELS[o.status]}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav className="flex items-center justify-center gap-3 text-sm" aria-label="Pagination">
          {page > 1 && <Link className="btn btn-ghost" href={link({ page: String(page - 1) })}>← Newer</Link>}
          <span className="text-muted">Page {page} of {pages}</span>
          {page < pages && <Link className="btn btn-ghost" href={link({ page: String(page + 1) })}>Older →</Link>}
        </nav>
      )}

      {/* Stock alerts, folded away so they don't crowd the orders */}
      {(low.length > 0 || expiring.length > 0) && (
        <details className="card group p-4">
          <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium">
            <span>
              Stock alerts:{" "}
              {low.length > 0 && <span className="text-red-700">{low.length} low or out of stock</span>}
              {low.length > 0 && expiring.length > 0 && " · "}
              {expiring.length > 0 && <span className="text-amber-700">{expiring.length} batches expiring within 90 days</span>}
            </span>
            <span className="text-muted transition group-open:rotate-180" aria-hidden>⌄</span>
          </summary>
          <div className="mt-4 grid gap-6 text-sm md:grid-cols-2">
            {low.length > 0 && (
              <ul className="space-y-1">
                <li className="font-semibold">Low or out of stock</li>
                {low.slice(0, 15).map((p) => (
                  <li key={p.id}><Link href={`/admin/products/${p.id}`} className="hover:text-brand hover:underline">{p.name}</Link></li>
                ))}
              </ul>
            )}
            {expiring.length > 0 && (
              <ul className="space-y-1">
                <li className="font-semibold">Expiring soon</li>
                {expiring.slice(0, 15).map(({ p, b }) => (
                  <li key={b.id}>
                    <Link href={`/admin/products/${p.id}`} className="hover:text-brand hover:underline">{p.name}</Link>{" "}
                    <span className="text-muted">batch {b.batchNo} · {b.expiryDate!.toLocaleDateString("en-GB")} · {b.quantity} left</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </details>
      )}
    </div>
  );
}
