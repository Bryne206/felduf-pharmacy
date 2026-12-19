import Link from "next/link";
import type { OrderStatus } from "@prisma/client";
import { requireCustomer } from "@/lib/customerAuth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { OPEN_STATUSES, STATUS_LABEL } from "@/lib/orderStatus";

export const metadata = { title: "Track your order", robots: { index: false } };
export const dynamic = "force-dynamic";

const STEPS: OrderStatus[] = ["PENDING_PAYMENT", "PAID", "PROCESSING", "OUT_FOR_DELIVERY", "DELIVERED"];
const STEP_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Placed",
  PAID: "Paid",
  PROCESSING: "Preparing",
  OUT_FOR_DELIVERY: "On the way",
  DELIVERED: "Delivered",
};

// Orders still on their way, for the signed-in customer.
export default async function TrackPage() {
  const me = await requireCustomer("/track");
  const orders = await db.order.findMany({
    where: { customerId: me.id, status: { in: OPEN_STATUSES } },
    orderBy: { createdAt: "desc" },
    include: { items: { select: { name: true, quantity: true } } },
  });

  return (
    <div className="container-page max-w-3xl py-8 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h1 className="text-2xl font-semibold sm:text-3xl">Track your orders</h1>
        <Link href="/account" className="text-sm text-brand hover:underline">All orders</Link>
      </div>

      {orders.length === 0 ? (
        <div className="card mt-6 p-8 text-center text-sm text-muted">
          Nothing on the way right now.{" "}
          <Link href="/account" className="font-semibold text-brand hover:underline">See past orders</Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {orders.map((o) => {
            const pod = o.paymentMethod === "PAY_ON_DELIVERY";
            const steps = pod ? STEPS.filter((s) => s !== "PAID") : STEPS;
            const paid = o.paymentStatus === "PAID";
            const status = !pod && paid && o.status === "PENDING_PAYMENT" ? "PAID" : o.status;
            const at = Math.max(0, steps.indexOf(status));
            return (
              <li key={o.id}>
                <Link href={`/order/${o.reference}`} className="card block p-4 transition hover:border-brand/40">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">
                        {o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}
                      </div>
                      <div className="text-xs text-muted">
                        <span className="font-mono">{o.reference}</span>, {formatMoney(o.totalMinor)}
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-brand">{STATUS_LABEL[status]}</span>
                  </div>
                  <ol className="mt-3 flex gap-1" aria-label="Progress">
                    {steps.map((s, i) => (
                      <li key={s} className="flex-1">
                        <span className={`block h-1.5 rounded-full ${i <= at ? "bg-brand" : "bg-line"}`} />
                        <span className={`mt-1 hidden text-[11px] sm:block ${i <= at ? "text-ink" : "text-muted"}`}>
                          {STEP_LABEL[s]}
                        </span>
                      </li>
                    ))}
                  </ol>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
