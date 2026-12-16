"use client";

import { useActionState, useState } from "react";
import { placeOrder, type FormState } from "@/app/actions";
import { formatMoney } from "@/lib/money";

type Zone = { id: string; name: string; feeMinor: number; freeOverMinor: number | null };

export default function CheckoutForm({
  zones,
  lines,
  subtotalMinor,
  needsPrescription,
  podMaxMinor,
  paystackEnabled,
  bankEnabled,
}: {
  zones: Zone[];
  lines: { name: string; qty: number; lineMinor: number }[];
  subtotalMinor: number;
  needsPrescription: boolean;
  podMaxMinor: number;
  paystackEnabled: boolean;
  bankEnabled: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(placeOrder, {});
  const [zoneId, setZoneId] = useState(zones[0]?.id ?? "");
  const zone = zones.find((z) => z.id === zoneId);
  const delivery =
    !zone ? 0 : zone.freeOverMinor != null && subtotalMinor >= zone.freeOverMinor ? 0 : zone.feeMinor;
  const total = subtotalMinor + delivery;
  const podAllowed = total <= podMaxMinor;

  const methods = [
    paystackEnabled && {
      value: "PAYSTACK",
      title: "Mobile money or card",
      note: "MTN, Vodafone, AirtelTigo, Visa, Mastercard — pay securely online.",
    },
    bankEnabled && {
      value: "BANK_TRANSFER",
      title: "Bank transfer",
      note: "We show our account details after you order. Best for larger purchases.",
    },
    podAllowed && {
      value: "PAY_ON_DELIVERY",
      title: "Pay on delivery",
      note: `Cash or mobile money when it arrives (orders up to ${formatMoney(podMaxMinor)}).`,
    },
  ].filter(Boolean) as { value: string; title: string; note: string }[];

  const [method, setMethod] = useState(methods[0]?.value ?? "PAY_ON_DELIVERY");
  const selected = methods.some((m) => m.value === method) ? method : methods[0]?.value;

  return (
    <form action={action} className="checkout-layout">
      <div className="checkout-main">
        <section className="box">
          <h2>Your details</h2>
          <div className="form-grid form-grid--2">
            <div className="field">
              <label className="label" htmlFor="name">Full name</label>
              <input id="name" name="name" required autoComplete="name" className="input" />
            </div>
            <div className="field">
              <label className="label" htmlFor="phone">Phone (for delivery)</label>
              <input id="phone" name="phone" type="tel" required autoComplete="tel" className="input" placeholder="024 000 0000" />
            </div>
            <div className="field span-2">
              <label className="label" htmlFor="email">Email (for your receipt)</label>
              <input id="email" name="email" type="email" required autoComplete="email" className="input" />
            </div>
          </div>
        </section>

        <section className="box">
          <h2>Delivery</h2>
          <div className="field">
            <label className="label" htmlFor="zoneId">Delivery area</label>
            <select
              id="zoneId"
              name="zoneId"
              className="input"
              value={zoneId}
              onChange={(e) => setZoneId(e.target.value)}
            >
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name} · {formatMoney(z.feeMinor)}
                </option>
              ))}
            </select>
            {zone?.freeOverMinor != null && (
              <p className="hint">
                {subtotalMinor >= zone.freeOverMinor
                  ? "Free delivery applied to this order."
                  : `Free delivery on orders over ${formatMoney(zone.freeOverMinor)}.`}
              </p>
            )}
          </div>
          <div className="field">
            <label className="label" htmlFor="address">Address and landmark</label>
            <textarea id="address" name="address" rows={3} required className="input" placeholder="House number, street, nearest landmark" />
          </div>
          <div className="field">
            <label className="label" htmlFor="notes">Notes (optional)</label>
            <input id="notes" name="notes" className="input" maxLength={500} />
          </div>
        </section>

        {needsPrescription && (
          <section className="box">
            <h2>Prescription</h2>
            <p className="muted small">
              Your cart has prescription-only medicine. Upload a clear photo or
              PDF of your prescription (max 5 MB). Our pharmacist will check it
              before dispatch.
            </p>
            <div className="field">
              <input name="prescription" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required className="input" />
            </div>
          </section>
        )}

        <section className="box">
          <h2>Payment</h2>
          {methods.length === 0 && (
            <p className="notice notice--danger">
              No payment method is available for this order. Please contact us.
            </p>
          )}
          {methods.map((m) => (
            <label
              key={m.value}
              className={`option${selected === m.value ? " is-selected" : ""}`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value={m.value}
                checked={selected === m.value}
                onChange={() => setMethod(m.value)}
              />
              <span>
                <strong>{m.title}</strong>
                <span>{m.note}</span>
              </span>
            </label>
          ))}
        </section>
      </div>

      <aside className="box summary">
        <h2>Order summary</h2>
        <ul className="rows">
          {lines.map((l) => (
            <li key={l.name}>
              <span>{l.name} × {l.qty}</span>
              <span>{formatMoney(l.lineMinor)}</span>
            </li>
          ))}
        </ul>
        <dl className="rows">
          <div>
            <dt className="muted">Subtotal</dt>
            <dd>{formatMoney(subtotalMinor)}</dd>
          </div>
          <div>
            <dt className="muted">Delivery</dt>
            <dd>{delivery === 0 ? "Free" : formatMoney(delivery)}</dd>
          </div>
          <div className="rows__total">
            <dt>Total</dt>
            <dd>{formatMoney(total)}</dd>
          </div>
        </dl>

        {state.error && (
          <p role="alert" className="notice notice--danger" style={{ marginTop: "1rem" }}>
            {state.error}
          </p>
        )}
        <button className="btn btn--primary btn--large btn--block" disabled={pending || methods.length === 0}>
          {pending ? "Placing order…" : selected === "PAYSTACK" ? "Pay now" : "Place order"}
        </button>
      </aside>
    </form>
  );
}
