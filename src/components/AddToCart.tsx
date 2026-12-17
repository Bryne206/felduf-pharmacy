"use client";

import { useState, useTransition } from "react";
import { addToCart } from "@/app/actions";
import { CartIcon } from "./Icons";
import Spinner from "./Spinner";

export default function AddToCart({
  productId,
  stock,
}: {
  productId: string;
  stock: number;
}) {
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [pending, start] = useTransition();

  if (stock <= 0) {
    return (
      <button className="btn btn-ghost w-full" disabled>
        Out of stock
      </button>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-3">
        <div className="flex items-center rounded-full border border-line bg-card">
          <button
            type="button"
            className="h-10 w-10 text-lg transition active:scale-90"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            aria-label="Decrease quantity"
          >
            −
          </button>
          <span className="w-8 text-center text-sm font-semibold" aria-live="polite">
            {qty}
          </span>
          <button
            type="button"
            className="h-10 w-10 text-lg transition active:scale-90"
            onClick={() => setQty((q) => Math.min(stock, q + 1))}
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
        <button
          type="button"
          disabled={pending}
          className="btn btn-primary flex-1"
          onClick={() =>
            start(async () => {
              const res = await addToCart(productId, qty);
              if ("error" in res && res.error) {
                setMessage({ text: res.error, ok: false });
              } else {
                // the action already refreshes the cart count, so no extra reload
                setMessage({ text: "Added to your cart.", ok: true });
              }
            })
          }
        >
          {pending ? <Spinner /> : <CartIcon className="h-4 w-4" />}
          {pending ? "Adding…" : "Add to cart"}
        </button>
      </div>
      {message && (
        <p className={`mt-2 text-sm ${message.ok ? "text-brand" : "text-red-600"}`} role="status">
          {message.text}{" "}
          {message.ok && (
            <a href="/cart" className="font-semibold underline">
              View cart
            </a>
          )}
        </p>
      )}
    </div>
  );
}
