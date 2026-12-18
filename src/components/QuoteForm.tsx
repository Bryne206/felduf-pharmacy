"use client";

import { useActionState } from "react";
import { submitQuote, type FormState } from "@/app/actions";
import Spinner from "./Spinner";

export default function QuoteForm({
  productId,
  productName,
}: {
  productId?: string;
  productName?: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitQuote, {});

  if (state.ok) {
    return (
      <div className="card mt-8 p-8 text-center">
        <h2 className="text-2xl font-semibold">Request received</h2>
        <p className="mt-2 text-muted">
          Thank you. We&apos;ll contact you shortly with your quote.
        </p>
      </div>
    );
  }

  const v = state.values ?? {};
  return (
    // A new key after each attempt re-fills the fields with what was typed.
    <form key={state.attempt ?? 0} action={action} className="card mt-8 space-y-4 p-6">
      {productId && <input type="hidden" name="productId" value={productId} />}
      {productName && (
        <p className="rounded-xl bg-brand-soft p-3 text-sm text-brand-dark">
          Quote for: <b>{productName}</b>
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="name">Your name</label>
          <input id="name" name="name" defaultValue={v.name} required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="organisation">Clinic / hospital (optional)</label>
          <input id="organisation" name="organisation" defaultValue={v.organisation} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone / WhatsApp</label>
          <input id="phone" name="phone" defaultValue={v.phone} type="tel" required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="email">Email (optional)</label>
          <input id="email" name="email" defaultValue={v.email} type="email" className="input" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="quantity">Quantity (optional)</label>
        <input id="quantity" name="quantity" defaultValue={v.quantity} type="number" min={1} className="input sm:w-40" />
      </div>
      <div>
        <label className="label" htmlFor="message">What do you need?</label>
        <textarea id="message" name="message" defaultValue={v.message} rows={5} required className="input" placeholder="Items, quantities, delivery location, timeline…" />
      </div>
      {state.error && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>
      )}
      <button className="btn btn-primary" disabled={pending}>
        {pending && <Spinner />}
        {pending ? "Sending…" : "Send request"}
      </button>
    </form>
  );
}
