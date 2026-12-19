"use client";

import { useActionState, useEffect, useState } from "react";
import { placeOrder, type FormState } from "@/app/actions";
import { formatMoney } from "@/lib/money";
import Spinner from "./Spinner";

type Zone = { id: string; name: string; feeMinor: number; freeOverMinor: number | null };

export default function CheckoutForm({
  zones,
  lines,
  subtotalMinor,
  needsPrescription,
  podMaxMinor,
  paystackEnabled,
  bankEnabled,
  prefill,
}: {
  zones: Zone[];
  lines: { name: string; qty: number; lineMinor: number }[];
  subtotalMinor: number;
  needsPrescription: boolean;
  podMaxMinor: number;
  paystackEnabled: boolean;
  bankEnabled: boolean;
  // Saved details of a signed-in customer.
  prefill?: { name: string; phone: string; email: string; address: string; zoneId: string };
}) {
  const [state, action, isPending] = useActionState<FormState, FormData>(placeOrder, {});
  // Online payment: go to Paystack with a normal page load.
  useEffect(() => {
    if (state.payUrl) window.location.assign(state.payUrl);
  }, [state.payUrl]);
  // Back button from Paystack can restore this page from the browser's cache
  // with the button still saying "Opening Paystack…". Load it fresh instead.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);
  const pending = isPending || Boolean(state.payUrl);
  const [zoneId, setZoneId] = useState(
    prefill?.zoneId && zones.some((z) => z.id === prefill.zoneId) ? prefill.zoneId : (zones[0]?.id ?? ""),
  );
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

  const v: Record<string, string | undefined> = state.values ?? prefill ?? {};
  return (
    // A new key after each attempt re-fills the fields with what was typed,
    // so an error (e.g. "out of stock") doesn't wipe the customer's details.
    <form
      key={state.attempt ?? 0}
      action={action}
      className="mt-6 grid gap-6 lg:mt-8 lg:grid-cols-[1fr_360px] lg:gap-8"
    >
      <div className="space-y-8">
        <section className="card space-y-4 p-4 sm:p-6">
          <h2 className="text-xl font-semibold">Your details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="name">Full name</label>
              <input id="name" name="name" defaultValue={v.name} required autoComplete="name" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="phone">Phone (for delivery)</label>
              <input id="phone" name="phone" defaultValue={v.phone} type="tel" required autoComplete="tel" className="input" placeholder="024 000 0000" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="email">Email (for your receipt)</label>
            <input id="email" name="email" defaultValue={v.email} type="email" required readOnly className="input bg-brand-soft/30 text-muted" />
          </div>
        </section>

        <section className="card space-y-4 p-4 sm:p-6">
          <h2 className="text-xl font-semibold">Delivery</h2>
          <div>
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
              <p className="mt-1.5 text-xs text-muted">
                {subtotalMinor >= zone.freeOverMinor
                  ? "Free delivery applied to this order."
                  : `Free delivery on orders over ${formatMoney(zone.freeOverMinor)}.`}
              </p>
            )}
          </div>
          <div>
            <label className="label" htmlFor="address">Address and landmark</label>
            <textarea id="address" name="address" defaultValue={v.address} rows={3} required className="input" placeholder="House number, street, nearest landmark" />
          </div>
          <div>
            <label className="label" htmlFor="notes">Notes (optional)</label>
            <input id="notes" name="notes" defaultValue={v.notes} className="input" maxLength={500} />
          </div>
        </section>

        {needsPrescription && (
          <section className="card space-y-3 p-4 sm:p-6">
            <h2 className="text-xl font-semibold">Prescription</h2>
            <p className="text-sm text-muted">
              Your cart has prescription-only medicine. Upload a clear photo or
              PDF of your prescription (max 5 MB). Our pharmacist will check it
              before dispatch.
            </p>
            {state.error && (
              <p className="text-sm font-medium text-amber-700">
                For your security, please choose the prescription file again.
              </p>
            )}
            <input name="prescription" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required className="input" />
          </section>
        )}

        <section className="card space-y-3 p-4 sm:p-6">
          <h2 className="text-xl font-semibold">Payment</h2>
          {methods.length === 0 && (
            <p className="text-sm text-red-600">
              No payment method is available for this order. Please contact us.
            </p>
          )}
          {methods.map((m) => (
            <label
              key={m.value}
              className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition ${selected === m.value ? "border-brand bg-brand-soft/50" : "border-line"}`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value={m.value}
                checked={selected === m.value}
                onChange={() => setMethod(m.value)}
                className="mt-1 accent-brand"
              />
              <span>
                <span className="block font-semibold">{m.title}</span>
                <span className="block text-sm text-muted">{m.note}</span>
              </span>
            </label>
          ))}
        </section>
      </div>

      <aside className="card h-fit space-y-4 p-4 sm:p-6 lg:sticky lg:top-24">
        <h2 className="text-xl font-semibold">Order summary</h2>
        <ul className="space-y-2 text-sm">
          {lines.map((l) => (
            <li key={l.name} className="flex justify-between gap-3">
              <span>{l.name} × {l.qty}</span>
              <span className="font-medium">{formatMoney(l.lineMinor)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd>{formatMoney(subtotalMinor)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Delivery</dt>
            <dd>{delivery === 0 ? "Free" : formatMoney(delivery)}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-3 text-lg font-bold">
            <dt>Total</dt>
            <dd className="text-brand">{formatMoney(total)}</dd>
          </div>
        </dl>

        {state.error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {state.error}
          </p>
        )}
        <button className="btn btn-primary w-full !py-3" disabled={pending || methods.length === 0}>
          {pending && <Spinner />}
          {state.payUrl ? "Opening Paystack…" : pending ? "Placing order…" : selected === "PAYSTACK" ? "Pay now" : "Place order"}
        </button>
      </aside>
    </form>
  );
}
