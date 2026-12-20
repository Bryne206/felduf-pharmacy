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
    <div className="space-y-4">
      <Link href="/admin/customers" className="text-sm text-muted hover:text-brand">Customers</Link>

      <div className="card space-y-3 p-4 sm:flex sm:items-center sm:gap-4 sm:space-y-0 sm:p-5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar name={c.name} avatarKey={c.avatarKey} className="h-12 w-12 shrink-0 text-lg sm:h-14 sm:w-14" />
          <div className="min-w-0">
            <h1 className="break-words text-xl font-semibold leading-tight sm:text-2xl">{c.name}</h1>
            <p className="whitespace-nowrap text-sm text-muted">
              {c.orders.length} order{c.orders.length === 1 ? "" : "s"} · {formatMoney(paid)} paid
            </p>
          </div>
        </div>
        {/* Full-width buttons under the name on phones */}
        <div className={`grid gap-2 sm:flex sm:shrink-0 ${wa ? "grid-cols-2" : "grid-cols-1"}`}>
          <a href={`tel:${c.phone}`} className="btn btn-ghost !py-2">Call</a>
          {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp !py-2">WhatsApp</a>}
        </div>
      </div>

      <dl className="card grid grid-cols-2 gap-x-4 gap-y-3 p-4 text-sm sm:p-5">
        {facts.map((f) => (
          <div key={f.label} className={`min-w-0 ${f.label === "Email" || f.label === "Address" ? "col-span-2 sm:col-span-1" : ""}`}>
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
