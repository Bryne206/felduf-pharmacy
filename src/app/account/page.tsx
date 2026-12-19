import Link from "next/link";
import { requireCustomer } from "@/lib/customerAuth";
import { db } from "@/lib/db";
import { OPEN_STATUSES } from "@/lib/orderStatus";
import AccountShell from "@/components/account/AccountShell";
import OrderList from "@/components/account/OrderList";

export const metadata = { title: "My orders", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  const me = await requireCustomer("/account");
  const { reset } = await searchParams;

  const orders = await db.order.findMany({
    where: { customerId: me.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      reference: true,
      status: true,
      totalMinor: true,
      createdAt: true,
      items: { select: { name: true, quantity: true } },
    },
  });
  const open = orders.filter((o) => OPEN_STATUSES.includes(o.status));
  const past = orders.filter((o) => !OPEN_STATUSES.includes(o.status));

  return (
    <AccountShell me={me}>
      {reset && <p role="status" className="mb-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">Your password was changed.</p>}
      {orders.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted">
          You haven&apos;t ordered anything yet. <Link href="/shop" className="font-semibold text-brand hover:underline">Browse the shop</Link>
        </div>
      ) : (
        <div className="space-y-6">
          {open.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">In progress</h2>
              <OrderList orders={open} />
            </section>
          )}
          {past.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">Past orders</h2>
              <OrderList orders={past} />
            </section>
          )}
        </div>
      )}
    </AccountShell>
  );
}
