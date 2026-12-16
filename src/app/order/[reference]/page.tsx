import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { config, whatsappLink } from "@/lib/config";
import { formatMoney } from "@/lib/money";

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

  const progressClass =
    order.paymentMethod === "PAY_ON_DELIVERY" ? "progress--3" : "progress--5";

  return (
    <div className="wrap wrap--narrow page">
      <p className="muted small">Order {order.reference}</p>
      <h1 style={{ marginTop: "0.25rem" }}>
        {cancelled
          ? "Order cancelled"
          : isPaid
            ? "Thank you — payment received"
            : "Thank you — we've got your order"}
      </h1>
      <p className="muted" style={{ marginTop: "0.5rem" }}>
        Order recorded for <strong style={{ color: "var(--ink)" }}>{order.email}</strong>.{" "}
        {order.paymentMethod === "BANK_TRANSFER" && !isPaid
          ? "Complete your transfer and send your receipt on WhatsApp so we can mark it as Paid."
          : "Keep this page handy to track your order status."}
      </p>

      <p className="notice order-note">
        Save this page&apos;s link. You can also find your order any time under{" "}
        <Link href="/track" className="text-link">Track order</Link> with your reference
        and phone number. We email you at each step.
      </p>

      {payment === "failed" && (
        <p className="notice notice--danger order-note">
          We couldn&apos;t start the online payment. Your order is saved —
          please{" "}
          <a
            className="text-link"
            href={whatsappLink(`Hello, I need help paying for order ${order.reference}.`)}
          >
            message us on WhatsApp
          </a>{" "}
          and we&apos;ll sort it out.
        </p>
      )}

      {order.paymentMethod === "BANK_TRANSFER" && !isPaid && !cancelled && (
        <div className="box order-box">
          <h2>Pay by bank transfer</h2>
          <p className="muted small" style={{ marginTop: "0.25rem" }}>
            Transfer {formatMoney(order.totalMinor)} using the reference{" "}
            <b>{order.reference}</b>, then send us the receipt on WhatsApp.
          </p>
          <dl className="kv" style={{ marginTop: "1rem" }}>
            <dt>Bank</dt>
            <dd>{config.bank.name}</dd>
            <dt>Account name</dt>
            <dd>{config.bank.accountName}</dd>
            <dt>Account no.</dt>
            <dd>{config.bank.accountNumber}</dd>
          </dl>
          <a
            href={whatsappLink(
              `Hello, I've paid ${formatMoney(order.totalMinor)} for order ${order.reference}. Here is my receipt.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--whatsapp"
          >
            Send receipt on WhatsApp
          </a>
        </div>
      )}

      {!cancelled && (
        <ol className={`progress ${progressClass}`}>
          {steps.map((s, i) => (
            <li key={s.key} className={i <= currentIndex ? "is-done" : ""}>
              {s.label}
            </li>
          ))}
        </ol>
      )}

      <div className="box order-box">
        <h2>Items</h2>
        <ul className="rows" style={{ marginTop: "0.5rem" }}>
          {order.items.map((i) => (
            <li key={i.id}>
              <span>
                {i.name} × {i.quantity}
              </span>
              <span>{formatMoney(i.unitPriceMinor * i.quantity)}</span>
            </li>
          ))}
          <li className="muted">
            <span>Delivery ({order.zone.name})</span>
            <span>{order.deliveryMinor === 0 ? "Free" : formatMoney(order.deliveryMinor)}</span>
          </li>
          <li className="rows__total">
            <span>Total</span>
            <span>{formatMoney(order.totalMinor)}</span>
          </li>
        </ul>
        <p className="muted small" style={{ marginTop: "0.75rem" }}>Delivering to: {order.address}</p>
      </div>

      <Link href="/shop" className="btn btn--ghost" style={{ marginTop: "2rem" }}>
        Continue shopping
      </Link>
    </div>
  );
}
