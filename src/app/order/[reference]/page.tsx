import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { config, whatsappLink } from "@/lib/config";
import { formatMoney } from "@/lib/money";
import { hasOrderAccess } from "@/lib/orderAccess";
import { currentCustomer } from "@/lib/customerAuth";

export const metadata = { title: "Your order", robots: { index: false } };
export const dynamic = "force-dynamic";

const STEPS = [
  { key: "PENDING_PAYMENT", label: "Order placed" },
  { key: "PAID", label: "Paid" },
  { key: "PROCESSING", label: "Preparing" },
  { key: "OUT_FOR_DELIVERY", label: "On the way" },
  { key: "DELIVERED", label: "Delivered" },
] as const;

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ reference: string }>;
  searchParams: Promise<{ payment?: string }>;
}) {
  const { reference } = await params;
  const { payment } = await searchParams;
  const order = await db.order.findUnique({
    where: { reference },
    include: { items: true, zone: true },
  });
  if (!order) notFound();
  // Account orders are only shown to the customer who placed them. Older guest
  // orders keep the old rule: anyone with the link sees status and items, and the
  // address and email only show in the browser that placed the order.
  let full: boolean;
  if (order.customerId) {
    const me = await currentCustomer();
    if (!me) redirect(`/account/login?next=${encodeURIComponent(`/order/${order.reference}`)}`);
    if (me.id !== order.customerId) notFound();
    full = true;
  } else {
    full = await hasOrderAccess(order.reference);
  }
  const maskEmail = (e: string) => e.replace(/^(.).*(@.*)$/, "$1•••$2");

  const cancelled = order.status === "CANCELLED";
  const isPaid = order.paymentStatus === "PAID" || order.status === "PAID";

  // Cash-on-delivery orders skip the "Paid" step visually.
  const steps =
    order.paymentMethod === "PAY_ON_DELIVERY"
      ? STEPS.filter((s) => s.key !== "PAID" && s.key !== "PENDING_PAYMENT")
      : STEPS;

  // Reflect PAID even if order.status is still PENDING_PAYMENT in the DB.
  const effectiveStatusKey =
    order.paymentMethod !== "PAY_ON_DELIVERY" &&
      isPaid &&
      order.status === "PENDING_PAYMENT"
      ? "PAID"
      : order.status;

  const currentIndex = Math.max(
    0,
    steps.findIndex((s) => s.key === effectiveStatusKey),
  );

  const gridColsClass =
    order.paymentMethod === "PAY_ON_DELIVERY" ? "sm:grid-cols-3" : "sm:grid-cols-5";

  return (
    <div className="container-page max-w-3xl py-8 sm:py-12">
      <p className="text-sm text-muted">Order {order.reference}</p>
      <h1 className="mt-1 text-3xl font-semibold sm:text-4xl">
        {cancelled
          ? "Order cancelled"
          : isPaid
            ? "Thank you — payment received"
            : "Thank you — we've got your order"}
      </h1>
      <p className="mt-2 text-muted">
        Order recorded for <span className="font-medium text-foreground">{full ? order.email : maskEmail(order.email)}</span>.{" "}
        {order.paymentMethod === "BANK_TRANSFER" && !isPaid
          ? "Complete your transfer and send your receipt on WhatsApp so we can mark it as Paid."
          : "Keep this page handy to track your order status."}
      </p>

      <p className="mt-6 rounded-xl bg-brand-soft p-4 text-sm text-brand">
        You can find this order any time under{" "}
        <Link href="/track" className="underline">Track order</Link> when you&apos;re signed in.
        We email you at each step.
      </p>

      {payment === "pending" && !isPaid && !cancelled && (
        <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
          We&apos;re waiting for your payment to be confirmed. This page updates once it is.
        </p>
      )}

      {payment === "failed" && (
        <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          We couldn&apos;t start the online payment. Your order is saved —
          please{" "}
          <a
            className="underline"
            href={whatsappLink(`Hello, I need help paying for order ${order.reference}.`)}
          >
            message us on WhatsApp
          </a>{" "}
          and we&apos;ll sort it out.
        </p>
      )}

      {order.paymentMethod === "BANK_TRANSFER" && !isPaid && !cancelled && (
        <div className="card mt-6 space-y-1 p-6">
          <h2 className="text-xl font-semibold">Pay by bank transfer</h2>
          <p className="text-sm text-muted">
            Transfer {formatMoney(order.totalMinor)} using the reference{" "}
            <b>{order.reference}</b>, then send us the receipt on WhatsApp.
          </p>
          <dl className="mt-3 grid grid-cols-3 gap-y-1 text-sm">
            <dt className="text-muted">Bank</dt>
            <dd className="col-span-2 font-medium">{config.bank.name}</dd>
            <dt className="text-muted">Account name</dt>
            <dd className="col-span-2 font-medium">{config.bank.accountName}</dd>
            <dt className="text-muted">Account no.</dt>
            <dd className="col-span-2 font-medium">{config.bank.accountNumber}</dd>
          </dl>
          <a
            href={whatsappLink(
              `Hello, I've paid ${formatMoney(order.totalMinor)} for order ${order.reference}. Here is my receipt.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp mt-4"
          >
            Send receipt on WhatsApp
          </a>
        </div>
      )}

      {!cancelled && (
        <ol className={`mt-8 grid grid-cols-2 gap-3 ${gridColsClass}`}>
          {steps.map((s, i) => (
            <li
              key={s.key}
              className={`rounded-xl border p-3 text-center text-sm font-medium ${i <= currentIndex
                  ? "border-brand bg-brand-soft text-brand"
                  : "border-line text-muted"
                }`}
            >
              {s.label}
            </li>
          ))}
        </ol>
      )}

      <div className="card mt-8 p-6">
        <h2 className="text-xl font-semibold">Items</h2>
        <ul className="mt-3 divide-y divide-line text-sm">
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between py-2">
              <span>
                {i.name} × {i.quantity}
              </span>
              <span>{formatMoney(i.unitPriceMinor * i.quantity)}</span>
            </li>
          ))}
          <li className="flex justify-between py-2 text-muted">
            <span>Delivery ({order.zone.name})</span>
            <span>{order.deliveryMinor === 0 ? "Free" : formatMoney(order.deliveryMinor)}</span>
          </li>
          <li className="flex justify-between py-3 text-lg font-bold">
            <span>Total</span>
            <span className="text-brand">{formatMoney(order.totalMinor)}</span>
          </li>
        </ul>
        {full ? (
          <p className="mt-2 text-sm text-muted">Delivering to: {order.address}</p>
        ) : (
          <p className="mt-2 text-sm text-muted">
            Delivery details are hidden.{" "}
            <Link href={`/track?ref=${encodeURIComponent(order.reference)}`} className="underline">
              Confirm your phone number
            </Link>{" "}
            to see them.
          </p>
        )}
      </div>

      <Link href="/shop" className="btn btn-ghost mt-8">
        Continue shopping
      </Link>
    </div>
  );
}