"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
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
  // The result is shown only AFTER the cart has finished updating, so the
  // "Added" message never appears before the button stops loading.
  const result = useRef<{ text: string; ok: boolean } | null>(null);
  // The header cart count updates at the same moment, not while the button
  // still says "Adding…".
  useEffect(() => {
    if (!pending && result.current) {
      setMessage(result.current);
      if (result.current.ok) window.dispatchEvent(new Event("cart:changed"));
      result.current = null;
    }
  }, [pending]);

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
              setMessage(null);
              const res = await addToCart(productId, qty);
              result.current =
                "error" in res && res.error
                  ? { text: res.error, ok: false }
                  : { text: "Added to your cart.", ok: true };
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
            <Link href="/cart" className="font-semibold underline">
              View cart
            </Link>
          )}
        </p>
      )}
    </div>
  );
}
