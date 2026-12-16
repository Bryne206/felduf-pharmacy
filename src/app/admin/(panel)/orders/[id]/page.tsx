import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { confirmPayment, updateOrderStatus } from "../../../actions";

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
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await db.order.findUnique({
    where: { id },
    include: { items: true, zone: true },
  });
  if (!order) notFound();

  const customerChat = `https://wa.me/${order.phone.replace(/\D/g, "").replace(/^0/, "233")}?text=${encodeURIComponent(`Hello ${order.customerName}, about your order ${order.reference}…`)}`;

  return (
    <div className="admin-stack">
      <Link href="/admin" className="back-link">All orders</Link>
      <h1>{order.reference}</h1>

      <div className="admin-cols admin-cols--side">
        <div className="admin-stack">
          <div className="box">
            <h2>Items</h2>
            <ul className="rows" style={{ marginTop: "0.5rem" }}>
              {order.items.map((i) => (
                <li key={i.id}>
                  <span>{i.name} × {i.quantity}</span>
                  <span>{formatMoney(i.unitPriceMinor * i.quantity)}</span>
                </li>
              ))}
              <li className="muted"><span>Delivery ({order.zone.name})</span><span>{formatMoney(order.deliveryMinor)}</span></li>
              <li className="rows__total"><span>Total</span><span>{formatMoney(order.totalMinor)}</span></li>
            </ul>
          </div>

          <div className="box">
            <h2>Customer</h2>
            <dl className="kv">
              <dt>Name</dt><dd>{order.customerName}</dd>
              <dt>Phone</dt><dd>{order.phone}</dd>
              <dt>Email</dt><dd>{order.email}</dd>
              <dt>Address</dt><dd style={{ whiteSpace: "pre-line" }}>{order.address}</dd>
              {order.notes && (<><dt>Notes</dt><dd>{order.notes}</dd></>)}
            </dl>
            <a href={customerChat} target="_blank" rel="noopener" className="btn btn--whatsapp" style={{ marginTop: "1rem" }}>Message on WhatsApp</a>
          </div>

          {order.prescriptionFile && (
            <div className="box">
              <h2>Prescription</h2>
              <a
                href={`/admin/files/${order.prescriptionFile}`}
                target="_blank"
                rel="noopener"
                className="btn btn--ghost"
              >
                Open uploaded prescription
              </a>
            </div>
          )}
        </div>

        <aside className="admin-stack">
          <form action={updateOrderStatus.bind(null, order.id)} className="box">
            <h2>Status</h2>
            <div className="field">
              <select name="status" defaultValue={order.status} className="input">
                {STATUSES.map(([v, l]) => (<option key={v} value={v}>{l}</option>))}
              </select>
            </div>
            <button className="btn btn--primary btn--block" style={{ marginTop: "0.75rem" }}>Update status</button>
            <p className="hint">Customers get an email when you mark an order out for delivery or delivered.</p>
          </form>

          <div className="box">
            <h2>Payment</h2>
            <p className="small">
              {order.paymentMethod.replaceAll("_", " ").toLowerCase()} ·{" "}
              <b>{order.paymentStatus === "PAID" ? "Paid" : "Unpaid"}</b>
            </p>
            {order.paymentStatus === "UNPAID" && order.status !== "CANCELLED" && (
              <form action={confirmPayment.bind(null, order.id)} style={{ marginTop: "0.75rem" }}>
                <button className="btn btn--ghost btn--block">Mark as paid</button>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
