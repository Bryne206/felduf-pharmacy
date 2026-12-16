"use client";

import { useActionState } from "react";
import { submitQuote, type FormState } from "@/app/actions";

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
      <div className="box quote-form center">
        <h2>Request received</h2>
        <p className="muted">Thank you. We&apos;ll contact you shortly with your quote.</p>
      </div>
    );
  }

  return (
    <form action={action} className="box quote-form">
      {productId && <input type="hidden" name="productId" value={productId} />}
      {productName && (
        <p className="notice">
          Quote for: <b>{productName}</b>
        </p>
      )}
      <div className="form-grid form-grid--2">
        <div className="field">
          <label className="label" htmlFor="name">Your name</label>
          <input id="name" name="name" required className="input" />
        </div>
        <div className="field">
          <label className="label" htmlFor="organisation">Clinic / hospital (optional)</label>
          <input id="organisation" name="organisation" className="input" />
        </div>
        <div className="field">
          <label className="label" htmlFor="phone">Phone / WhatsApp</label>
          <input id="phone" name="phone" type="tel" required className="input" />
        </div>
        <div className="field">
          <label className="label" htmlFor="email">Email (optional)</label>
          <input id="email" name="email" type="email" className="input" />
        </div>
      </div>
      <div className="field">
        <label className="label" htmlFor="quantity">Quantity (optional)</label>
        <input id="quantity" name="quantity" type="number" min={1} className="input input--auto" />
      </div>
      <div className="field">
        <label className="label" htmlFor="message">What do you need?</label>
        <textarea id="message" name="message" rows={5} required className="input" placeholder="Items, quantities, delivery location, timeline…" />
      </div>
      {state.error && (
        <p role="alert" className="notice notice--danger">{state.error}</p>
      )}
      <button className="btn btn--primary" disabled={pending}>
        {pending ? "Sending…" : "Send request"}
      </button>
    </form>
  );
}
