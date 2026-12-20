import { requireAdmin } from "@/lib/auth";
import SubmitButton from "@/components/SubmitButton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { config } from "@/lib/config";
import { confirmPayment, recheckPaystack, updateOrderStatus } from "../../../actions";

const STATUSES = [
  ["PENDING_PAYMENT", "Awaiting payment"],
  ["PAID", "Paid"],
  ["PROCESSING", "Preparing"],
  ["OUT_FOR_DELIVERY", "Out for delivery"],
  ["DELIVERED", "Delivered"],
  ["CANCELLED", "Cancelled (restores stock)"],
] as const;

export default async function AdminOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; checked?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const { error, checked } = await searchParams;
  const order = await db.order.findUnique({
    where: { id },
    include: { items: true, zone: true },
  });
  if (!order) notFound();

  const customerChat = `https://wa.me/${order.phone.replace(/\D/g, "").replace(/^0/, "233")}?text=${encodeURIComponent(`Hello ${order.customerName}, about your order ${order.reference}…`)}`;

  const statusText: Record<string, string> = {
    PENDING_PAYMENT: "we have received your order and are waiting for payment",
    PAID: "we have received your payment, thank you",
    PROCESSING: "your order is being prepared",
    OUT_FOR_DELIVERY: "your order is on its way to you",
    DELIVERED: "your order has been delivered. Thank you for shopping with us",
    CANCELLED: "your order has been cancelled",
  };
  const statusChat = `https://wa.me/${order.phone.replace(/\D/g, "").replace(/^0/, "233")}?text=${encodeURIComponent(
    `Hello ${order.customerName}, update on your order ${order.reference}: ${statusText[order.status]}. Track it here: ${config.siteUrl}/order/${order.reference}`,
  )}`;

  return (
    <div className="space-y-4">
      <Link href="/admin" className="text-sm text-muted hover:text-brand">Back to orders</Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{order.customerName}</h1>
          <p className="mt-1 text-sm text-muted">
            <span className="font-mono">{order.reference}</span> · placed{" "}
            {order.createdAt.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })} · {order.zone.name}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <span className="badge border border-line bg-card !px-3 !py-1">
            {STATUSES.find(([v]) => v === order.status)?.[1].replace(" (restores stock)", "")}
          </span>
          <span
            className={`badge !px-3 !py-1 ${order.paymentStatus === "PAID" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}
          >
            {order.paymentStatus === "PAID" ? "Paid" : "Unpaid"} · {order.paymentMethod.replaceAll("_", " ").toLowerCase()}
          </span>
          {order.prescriptionFile && <span className="badge bg-brand-soft !px-3 !py-1 text-brand">Prescription</span>}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <div className="card p-4 sm:p-5">
            <h2 className="text-base font-semibold">Items</h2>
            <ul className="mt-3 divide-y divide-line text-sm">
              {order.items.map((i) => (
                <li key={i.id} className="flex justify-between py-2">
                  <span>{i.name} × {i.quantity}</span>
                  <span>{formatMoney(i.unitPriceMinor * i.quantity)}</span>
                </li>
              ))}
              <li className="flex justify-between py-2 text-muted"><span>Delivery ({order.zone.name})</span><span>{formatMoney(order.deliveryMinor)}</span></li>
              <li className="flex justify-between py-2 text-lg font-bold"><span>Total</span><span>{formatMoney(order.totalMinor)}</span></li>
            </ul>
          </div>

          <div className="card p-4 sm:p-5 text-sm">
            <h2 className="text-base font-semibold">Customer</h2>
            <dl className="mt-3 grid grid-cols-3 gap-y-2">
              <dt className="text-muted">Name</dt><dd className="col-span-2">{order.customerName}</dd>
              <dt className="text-muted">Phone</dt><dd className="col-span-2">{order.phone}</dd>
              <dt className="text-muted">Email</dt><dd className="col-span-2">{order.email}</dd>
              <dt className="text-muted">Address</dt><dd className="col-span-2 whitespace-pre-line">{order.address}</dd>
              {order.notes && (<><dt className="text-muted">Notes</dt><dd className="col-span-2">{order.notes}</dd></>)}
            </dl>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={statusChat} target="_blank" rel="noopener" className="btn btn-whatsapp">Send status update on WhatsApp</a>
              <a href={customerChat} target="_blank" rel="noopener" className="btn btn-ghost">Message customer</a>
            </div>
          </div>

          {order.prescriptionFile && (
            <div className="card p-4 sm:p-5">
              <h2 className="text-base font-semibold">Prescription</h2>
              <a
                href={`/admin/files/${encodeURIComponent(order.prescriptionFile)}`}
                target="_blank"
                rel="noopener"
                className="btn btn-ghost mt-3"
              >
                Open uploaded prescription
              </a>
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <form action={updateOrderStatus.bind(null, order.id)} className="card space-y-3 p-4 sm:p-5">
            <h2 className="text-base font-semibold">Status</h2>
            {error === "unpaid" && (
              <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                This order is not paid yet. Confirm the payment first, then move it on.
              </p>
            )}
            <select name="status" defaultValue={order.status} className="input">
              {STATUSES.filter(([v]) => order.paymentStatus === "PAID" || order.paymentMethod === "PAY_ON_DELIVERY" || ["PENDING_PAYMENT", "CANCELLED"].includes(v) || v === order.status).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
            <SubmitButton className="btn btn-primary w-full">Update status</SubmitButton>
            <p className="text-xs text-muted">Customers get an email when you mark an order out for delivery or delivered.</p>
          </form>

          <div className="card space-y-3 p-4 sm:p-5 text-sm">
            <h2 className="text-base font-semibold">Payment</h2>
            <p>
              {order.paymentMethod.replaceAll("_", " ").toLowerCase()} ·{" "}
              <b>{order.paymentStatus === "PAID" ? "Paid" : "Unpaid"}</b>
              {order.paidAt && (
                <span className="text-muted"> · {order.paidAt.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Accra" })}</span>
              )}
            </p>
            {checked && (
              <p role="status" className={`rounded-xl p-3 ${checked === "paid" ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-800"}`}>
                {checked === "paid"
                  ? "Paystack confirms this order was paid."
                  : `Paystack says this payment is "${checked}". The order is marked unpaid, so it no longer counts as money received.`}
              </p>
            )}
            {error === "paystack-unreachable" && (
              <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-700">Couldn&apos;t reach Paystack. Please try again in a minute.</p>
            )}
            {order.paymentMethod === "PAYSTACK" && order.paymentStatus === "PAID" && (
              <form action={recheckPaystack.bind(null, order.id)}>
                <SubmitButton className="btn btn-ghost w-full">Re-check with Paystack</SubmitButton>
              </form>
            )}
            {order.paymentStatus === "PAID" && order.status === "CANCELLED" && (
              <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-700">
                Paid after it was cancelled, and the stock was gone. Refund the customer or arrange the items.
              </p>
            )}
            {order.paymentStatus === "UNPAID" && order.status !== "CANCELLED" && (
              <form action={confirmPayment.bind(null, order.id)} className="space-y-2">
                {error === "not-paid" && (
                  <p role="alert" className="rounded-xl bg-amber-50 p-3 text-amber-800">
                    Paystack has no successful payment for this order yet.
                  </p>
                )}
                <SubmitButton className="btn btn-ghost w-full">
                  {order.paymentMethod === "PAYSTACK"
                    ? "Check payment with Paystack"
                    : order.paymentMethod === "BANK_TRANSFER"
                      ? "Confirm bank transfer received"
                      : "Confirm cash/MoMo received"}
                </SubmitButton>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
