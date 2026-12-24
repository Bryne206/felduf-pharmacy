import Link from "next/link";
import { Prisma, type PaymentMethod } from "@prisma/client";
import SalesChart from "@/components/admin/SalesChart";
import ViewSelect from "@/components/admin/ViewSelect";
import {
  PERIODS, buildBuckets, change, fillBuckets, parsePeriod, previousRange, topSlices,
  type DayRow, type Period, type Slice,
} from "@/lib/analytics";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";

export const metadata = { title: "Analytics" };

const METHOD: Record<PaymentMethod, string> = {
  PAYSTACK: "Paystack",
  PAY_ON_DELIVERY: "Pay on delivery",
  BANK_TRANSFER: "Bank transfer",
};
const COLUMN = { day: "Day", week: "Week", month: "Month" };

// Columns are timestamps without a zone, holding UTC. Sending the date as text
// keeps the database's own time zone setting out of the comparison.
const at = (d: Date) => Prisma.sql`CAST(${d.toISOString()}::text AS timestamp)`;

function Bars({ title, rows, empty }: { title: string; rows: Slice[]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.total));
  return (
    <section className="card min-w-0 p-4">
      <h2 className="text-sm font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="mt-3 space-y-2.5 text-sm">
          {rows.map((r) => (
            <li key={r.href ?? r.name}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="flex min-w-0 items-baseline gap-1.5">
                  <span className="truncate">
                    {r.href ? <Link href={r.href} className="hover:text-brand hover:underline">{r.name}</Link> : r.name}
                  </span>
                  {r.note && <span className="shrink-0 text-xs text-muted">{r.note}</span>}
                </span>
                <span className="shrink-0 font-medium tabular-nums">{formatMoney(r.total)}</span>
              </div>
              <div
                className="mt-1 h-1.5 rounded-r bg-brand dark:bg-[#5a96da]"
                style={{ width: `${(r.total / max) * 100}%`, minWidth: r.total > 0 ? 2 : 0 }}
                aria-hidden
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  await requireOwner();
  const period = parsePeriod((await searchParams).period);
  const info = PERIODS[period];
  const now = new Date();
  const buckets = buildBuckets(period, now);
  const start = buckets[0].start;
  const prev = previousRange(period, now);

  // A sale is an order whose payment is confirmed. Paid orders that were then
  // cancelled are owed back to the customer, so they are left out and counted
  // separately below.
  const paid: Prisma.OrderWhereInput = { paymentStatus: "PAID", paidAt: { gte: start } };
  const sold: Prisma.OrderWhereInput = { ...paid, status: { not: "CANCELLED" } };
  const soldSql = Prisma.sql`o."paymentStatus" = 'PAID' AND o."status" <> 'CANCELLED' AND o."paidAt" >= ${at(start)}`;

  const [days, before, refunds, products, categories, methods, areas, zones, buyers] = await Promise.all([
    db.$queryRaw<DayRow[]>`
      SELECT date_trunc('day', o."paidAt") AS day, SUM(o."totalMinor")::float8 AS total, COUNT(*)::int AS orders
      FROM "Order" o WHERE ${soldSql} GROUP BY 1`,
    db.order.aggregate({
      where: { paymentStatus: "PAID", status: { not: "CANCELLED" }, paidAt: { gte: prev.start, lt: prev.end } },
      _sum: { totalMinor: true },
    }),
    db.order.aggregate({ where: { ...paid, status: "CANCELLED" }, _count: true, _sum: { totalMinor: true } }),
    db.$queryRaw<{ id: string; name: string; units: number; total: number }[]>`
      SELECT p."id", p."name", SUM(i."quantity")::int AS units, SUM(i."quantity" * i."unitPriceMinor")::float8 AS total
      FROM "OrderItem" i JOIN "Order" o ON o."id" = i."orderId" JOIN "Product" p ON p."id" = i."productId"
      WHERE ${soldSql} GROUP BY p."id", p."name" ORDER BY total DESC, p."name" LIMIT 6`,
    db.$queryRaw<{ name: string; total: number }[]>`
      SELECT c."name", SUM(i."quantity" * i."unitPriceMinor")::float8 AS total
      FROM "OrderItem" i JOIN "Order" o ON o."id" = i."orderId"
      JOIN "Product" p ON p."id" = i."productId" JOIN "Category" c ON c."id" = p."categoryId"
      WHERE ${soldSql} GROUP BY c."id", c."name"`,
    db.order.groupBy({ by: ["paymentMethod"], where: sold, _sum: { totalMinor: true }, _count: true }),
    db.order.groupBy({ by: ["zoneId"], where: sold, _sum: { totalMinor: true }, _count: true }),
    db.deliveryZone.findMany({ select: { id: true, name: true } }),
    db.$queryRaw<{ buyers: number; returning: number }[]>`
      SELECT COUNT(*)::int AS buyers, COUNT(*) FILTER (WHERE EXISTS (
        SELECT 1 FROM "Order" e WHERE lower(e."email") = b.email AND e."paymentStatus" = 'PAID'
          AND e."status" <> 'CANCELLED' AND e."paidAt" < ${at(start)}))::int AS returning
      FROM (SELECT DISTINCT lower(o."email") AS email FROM "Order" o WHERE ${soldSql}) b`,
  ]);

  const points = fillBuckets(buckets, days);
  const total = points.reduce((n, p) => n + p.total, 0);
  const orders = points.reduce((n, p) => n + p.orders, 0);
  const versus = change(total, before._sum.totalMinor ?? 0);
  const people = buyers[0] ?? { buyers: 0, returning: 0 };
  const zoneName = new Map(zones.map((z) => [z.id, z.name]));
  const orderNote = (n: number) => `${n} order${n === 1 ? "" : "s"}`;
  const empty = "No sales in this period.";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Analytics</h1>
        <ViewSelect
          key={period}
          name="period"
          base="/admin/analytics"
          label="Period"
          value={period}
          options={(Object.keys(PERIODS) as Period[]).map((p) => ({ value: p, label: PERIODS[p].label }))}
        />
      </div>

      <section className="card p-4">
        <h2 className="text-sm font-semibold">Sales, {info.label.toLowerCase()}</h2>
        <p className="mt-1 text-xl font-semibold">{formatMoney(total)}</p>
        <p className={`text-sm text-muted ${orders > 0 ? "mb-5" : ""}`}>
          {orders === 0
            ? "No confirmed payments in this period yet."
            : `${orders} paid order${orders === 1 ? "" : "s"}, ${formatMoney(Math.round(total / orders))} on average.`}
          {versus && ` Sales are ${versus} ${versus === "about the same" ? "as" : "on"} ${info.before}.`}
        </p>
        {orders > 0 && (
          <>
            <SalesChart key={period} points={points} label={`Sales by ${info.unit}, ${info.label.toLowerCase()}`} />
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-muted hover:text-ink">Show as a table</summary>
              <div className="mt-2 max-h-72 overflow-y-auto">
                <table className="table-admin w-full">
                  <thead>
                    <tr><th>{COLUMN[info.unit]}</th><th className="!text-right">Paid orders</th><th className="!text-right">Sales</th></tr>
                  </thead>
                  <tbody>
                    {points.toReversed().map((p) => (
                      <tr key={p.full}>
                        <td>{p.full}</td>
                        <td className="text-right tabular-nums">{p.orders}</td>
                        <td className="text-right tabular-nums">{formatMoney(p.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <Bars
          title="Best sellers"
          empty={empty}
          rows={products.map((p) => ({ name: p.name, note: `${p.units} sold`, href: `/admin/products/${p.id}`, total: p.total }))}
        />
        <Bars title="Sales by category" empty={empty} rows={topSlices(categories, 6)} />
        <Bars
          title="How people pay"
          empty={empty}
          rows={topSlices(methods.map((m) => ({ name: METHOD[m.paymentMethod], note: orderNote(m._count), total: m._sum.totalMinor ?? 0 })), 6)}
        />
        <Bars
          title="Delivery areas"
          empty={empty}
          rows={topSlices(areas.map((a) => ({ name: zoneName.get(a.zoneId) ?? "Unknown", note: orderNote(a._count), total: a._sum.totalMinor ?? 0 })), 6)}
        />
      </div>

      <div className="space-y-1 text-sm text-muted">
        {people.buyers > 0 && (
          <p>
            {people.buyers} customer{people.buyers === 1 ? "" : "s"} bought in this period, {people.returning} of them had bought before.
          </p>
        )}
        {refunds._count > 0 && (
          <p>
            Not counted: {orderNote(refunds._count)} worth {formatMoney(refunds._sum.totalMinor ?? 0)}, paid and then cancelled.
          </p>
        )}
        <p>Only confirmed payments count. Best sellers and categories leave out delivery fees.</p>
      </div>
    </div>
  );
}
