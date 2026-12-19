import Link from "next/link";
import { notFound } from "next/navigation";
import type { OrderStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import Avatar from "@/components/staff/Avatar";

export const metadata = { title: "Customer" };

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
const date = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const c = await db.customer.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      address: true,
      zoneId: true,
      avatarKey: true,
      createdAt: true,
      lastLoginAt: true,
      orders: {
        orderBy: { createdAt: "desc" },
        take: 100,
        select: { id: true, reference: true, status: true, paymentStatus: true, totalMinor: true, createdAt: true, _count: { select: { items: true } } },
      },
    },
  });
  if (!c) notFound();
  const zone = c.zoneId ? await db.deliveryZone.findUnique({ where: { id: c.zoneId }, select: { name: true } }) : null;
  const paid = c.orders.filter((o) => o.paymentStatus === "PAID").reduce((n, o) => n + o.totalMinor, 0);
  const waDigits = c.phone.replace(/\D/g, "");
  const wa = waDigits.length >= 9 ? `https://wa.me/233${waDigits.slice(-9)}` : null;

  const facts = [
    { label: "Phone", value: c.phone },
    { label: "Email", value: c.email },
    { label: "Usual area", value: zone?.name ?? "Not set" },
    { label: "Address", value: c.address || "Not set" },
    { label: "Joined", value: date(c.createdAt) },
    { label: "Last signed in", value: c.lastLoginAt ? date(c.lastLoginAt) : "Never" },
  ];

  return (
    <div className="space-y-5">
      <Link href="/admin/customers" className="text-sm text-muted hover:text-brand">Customers</Link>

      <div className="card flex flex-wrap items-center gap-4 p-5">
        <Avatar name={c.name} avatarKey={c.avatarKey} className="h-16 w-16 text-xl" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-semibold">{c.name}</h1>
          <p className="text-sm text-muted">
            {c.orders.length} order{c.orders.length === 1 ? "" : "s"}, {formatMoney(paid)} paid
          </p>
        </div>
        <div className="flex gap-2">
          <a href={`tel:${c.phone}`} className="btn btn-ghost">Call</a>
          {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">WhatsApp</a>}
        </div>
      </div>

      <dl className="card grid gap-x-6 gap-y-3 p-5 text-sm sm:grid-cols-2">
        {facts.map((f) => (
          <div key={f.label} className="min-w-0">
            <dt className="text-xs text-muted">{f.label}</dt>
            <dd className="break-words">{f.value}</dd>
          </div>
        ))}
      </dl>

      <section>
        <h2 className="mb-2 font-semibold">Orders</h2>
        {c.orders.length === 0 ? (
          <div className="card p-8 text-center text-sm text-muted">No orders yet.</div>
        ) : (
          <ul className="card divide-y divide-line overflow-hidden">
            {c.orders.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-4 px-4 py-2.5 transition hover:bg-brand-soft/40">
                  <div className="min-w-0">
                    <div className="font-mono text-sm">{o.reference}</div>
                    <div className="text-xs text-muted">{date(o.createdAt)}, {o._count.items} item{o._count.items === 1 ? "" : "s"}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-5 text-sm">
                    <span className="hidden items-center gap-1.5 sm:flex">
                      <span className={`h-2 w-2 rounded-full ${DOT[o.status]}`} aria-hidden />
                      {LABELS[o.status]}
                    </span>
                    <span className="text-right font-semibold">
                      {formatMoney(o.totalMinor)}
                      <span className={`block text-xs font-normal ${o.paymentStatus === "PAID" ? "text-green-700" : "text-amber-700"}`}>
                        {o.paymentStatus === "PAID" ? "Paid" : "Unpaid"}
                      </span>
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
