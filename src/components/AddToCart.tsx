"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addToCart } from "@/app/actions";

export default function AddToCart({
  productId,
  stock,
}: {
  productId: string;
  stock: number;
}) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [pending, start] = useTransition();

  if (stock <= 0) {
    return (
      <button className="btn btn--ghost btn--block" disabled>
        Out of stock
      </button>
    );
  }

  return (
    <div>
      <div className="add-to-cart">
        <div className="stepper">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            aria-label="Decrease quantity"
          >
            −
          </button>
          <output aria-live="polite">{qty}</output>
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(stock, q + 1))}
            aria-label="Increase quantity"
          >
            +
          </button>
        </div>
        <button
          type="button"
          disabled={pending}
          className="btn btn--primary"
          onClick={() =>
            start(async () => {
              const res = await addToCart(productId, qty);
              if ("error" in res && res.error) {
                setMessage({ text: res.error, ok: false });
              } else {
                setMessage({ text: "Added to your cart.", ok: true });
                router.refresh();
              }
            })
          }
        >
          {pending ? "Adding…" : "Add to cart"}
        </button>
      </div>
      {message && (
        <p className={`notice ${message.ok ? "notice--ok" : "notice--danger"}`} role="status">
          {message.text}{" "}
          {message.ok && (
            <a href="/cart" className="text-link">
              View cart
            </a>
          )}
        </p>
      )}
    </div>
  );
}
