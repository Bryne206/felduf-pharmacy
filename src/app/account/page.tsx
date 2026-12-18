import Link from "next/link";
import { redirect } from "next/navigation";
import type { OrderStatus } from "@prisma/client";
import { currentCustomer } from "@/lib/customerAuth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { DetailsForm, PasswordForm } from "@/components/account/Forms";
import { signOut } from "./actions";
import SubmitButton from "@/components/SubmitButton";

export const metadata = { title: "My account", robots: { index: false } };
export const dynamic = "force-dynamic";

const LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PAID: "Paid",
  PROCESSING: "Being prepared",
  OUT_FOR_DELIVERY: "On the way",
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

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  const me = await currentCustomer();
  if (!me) redirect("/account/login?next=/account");
  const { reset } = await searchParams;

  const [orders, zones] = await Promise.all([
    db.order.findMany({
      where: { customerId: me.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { items: { select: { name: true, quantity: true } } },
    }),
    db.deliveryZone.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
  ]);

  return (
    <div className="container-page max-w-4xl space-y-8 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold sm:text-4xl">Hello, {me.name.split(" ")[0]}</h1>
          <p className="mt-1 text-sm text-muted">{me.email}</p>
        </div>
        <form action={signOut}>
          <SubmitButton className="btn btn-ghost">Sign out</SubmitButton>
        </form>
      </div>
      {reset && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">Your password was changed.</p>}

      <section>
        <h2 className="text-xl font-semibold">Your orders</h2>
        {orders.length === 0 ? (
          <div className="card mt-3 p-8 text-center text-muted">
            No orders yet. <Link href="/shop" className="font-semibold text-brand underline">Start shopping</Link>
          </div>
        ) : (
          <ul className="card mt-3 divide-y divide-line overflow-hidden">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/order/${o.reference}`} className="flex items-center justify-between gap-4 px-4 py-3 transition hover:bg-brand-soft/40">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">
                      {o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}
                    </div>
                    <div className="text-xs text-muted">
                      <span className="font-mono">{o.reference}</span> · {o.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-semibold">{formatMoney(o.totalMinor)}</div>
                    <div className="flex items-center justify-end gap-1.5 text-xs text-muted">
                      <span className={`h-2 w-2 rounded-full ${DOT[o.status]}`} aria-hidden />
                      {LABELS[o.status]}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-6">
        <h2 className="text-xl font-semibold">Delivery details</h2>
        <p className="mt-1 text-sm text-muted">We fill these in for you at checkout.</p>
        <div className="mt-4">
          <DetailsForm
            initial={{ name: me.name, phone: me.phone, address: me.address ?? "", zoneId: me.zoneId ?? "" }}
            zones={zones}
          />
        </div>
      </section>

      <section className="card p-6">
        <h2 className="text-xl font-semibold">Password</h2>
        <div className="mt-4"><PasswordForm /></div>
      </section>
    </div>
  );
}
