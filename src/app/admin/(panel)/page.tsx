import Link from "next/link";
import type { OrderStatus } from "@prisma/client";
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

const TAGS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "tag--warn",
  PAID: "",
  PROCESSING: "",
  OUT_FOR_DELIVERY: "tag--accent",
  DELIVERED: "tag--ok",
  CANCELLED: "tag--danger",
};

export default async function AdminOrders({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const filter = status && status in LABELS ? (status as OrderStatus) : undefined;

  const [orders, counts, lowStock] = await Promise.all([
    db.order.findMany({
      where: filter ? { status: filter } : {},
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { zone: true },
    }),
    db.order.groupBy({ by: ["status"], _count: true }),
    db.product.findMany({
      where: { published: true, quoteOnly: false },
      include: { batches: true },
    }),
  ]);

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
    <div className="admin-stack-lg">
      <div className="filter-tabs">
        <Link href="/admin" className={`filter-tab${!filter ? " is-active" : ""}`}>
          All
        </Link>
        {(Object.keys(LABELS) as OrderStatus[]).map((s) => (
          <Link
            key={s}
            href={`/admin?status=${s}`}
            className={`filter-tab${filter === s ? " is-active" : ""}`}
          >
            {LABELS[s]} ({countOf(s)})
          </Link>
        ))}
      </div>

      <div className="box box--flush">
        <table className="table table--stack">
          <thead>
            <tr><th>Order</th><th>Customer</th><th>Area</th><th>Total</th><th>Payment</th><th>Status</th></tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td data-label="">
                  <Link href={`/admin/orders/${o.id}`} className="cell-title">{o.reference}</Link>
                  <div className="cell-sub">{o.createdAt.toLocaleString("en-GB")}</div>
                </td>
                <td data-label="Customer"><div>{o.customerName}<div className="cell-sub">{o.phone}</div></div></td>
                <td data-label="Area">{o.zone.name}</td>
                <td data-label="Total"><strong>{formatMoney(o.totalMinor)}</strong></td>
                <td data-label="Payment">
                  <div>
                    <span className={`tag ${o.paymentStatus === "PAID" ? "tag--ok" : "tag--warn"}`}>
                      {o.paymentStatus === "PAID" ? "Paid" : "Unpaid"}
                    </span>
                    <div className="cell-sub">{o.paymentMethod.replaceAll("_", " ").toLowerCase()}</div>
                  </div>
                </td>
                <td data-label="Status"><span className={`tag ${TAGS[o.status]}`}>{LABELS[o.status]}</span></td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr><td data-label="" colSpan={6} className="is-empty">No orders yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {(low.length > 0 || expiring.length > 0) && (
        <div className="admin-cols admin-cols--2">
          {low.length > 0 && (
            <div className="box">
              <h2 className="box__title">Low or out of stock</h2>
              <ul className="list-plain small" style={{ marginTop: "0.75rem" }}>
                {low.slice(0, 10).map((p) => (
                  <li key={p.id}><Link href={`/admin/products/${p.id}`}>{p.name}</Link></li>
                ))}
              </ul>
            </div>
          )}
          {expiring.length > 0 && (
            <div className="box">
              <h2 className="box__title">Expiring within 90 days</h2>
              <ul className="list-plain small" style={{ marginTop: "0.75rem" }}>
                {expiring.slice(0, 10).map(({ p, b }) => (
                  <li key={b.id}>
                    <Link href={`/admin/products/${p.id}`}>{p.name}</Link>{" "}
                    <span className="muted">batch {b.batchNo} · {b.expiryDate!.toLocaleDateString("en-GB")} · {b.quantity} left</span>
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
