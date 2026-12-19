"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { setCartQty } from "@/app/actions";
import { formatMoney } from "@/lib/money";
import Spinner from "./Spinner";

export default function CartLineControls({
  productId,
  qty,
  stock,
  unitMinor,
}: {
  productId: string;
  qty: number;
  stock: number;
  unitMinor: number;
}) {
  const [value, setValue] = useState(qty);
  const [removing, setRemoving] = useState(false);
  const [pending, start] = useTransition();
  const inflight = useRef(0);
  const saved = useRef(false);

  // Update the header count once saving and the page refresh have finished.
  useEffect(() => {
    if (!pending && saved.current) {
      saved.current = false;
      window.dispatchEvent(new Event("cart:changed"));
    }
  }, [pending]);

  // Take the server's number again, but never while clicks are still being saved
  useEffect(() => {
    if (inflight.current === 0) setValue(qty);
  }, [qty]);

  function change(next: number) {
    setValue(next); // the number changes at once; saving happens behind it
    if (next <= 0) setRemoving(true);
    inflight.current += 1;
    start(async () => {
      try {
        await setCartQty(productId, next);
        saved.current = true;
      } finally {
        inflight.current -= 1;
      }
    });
  }

  return (
    <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-3">
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="h-8 w-8 rounded-full border border-line transition hover:border-brand active:scale-95 disabled:opacity-50"
          aria-label="Decrease"
          disabled={removing || value <= 1}
          onClick={() => change(value - 1)}
        >
          −
        </button>
        <span className="w-8 text-center text-sm font-semibold" aria-live="polite">
          {value}
        </span>
        <button
          type="button"
          className="h-8 w-8 rounded-full border border-line transition hover:border-brand active:scale-95 disabled:opacity-50"
          aria-label="Increase"
          disabled={removing || value >= stock}
          onClick={() => change(value + 1)}
        >
          +
        </button>
        <button
          type="button"
          className="ml-2 inline-flex items-center gap-1.5 text-sm text-muted underline hover:text-red-600 disabled:opacity-60"
          disabled={removing}
          onClick={() => change(0)}
        >
          {removing && <Spinner className="h-3 w-3" />}
          Remove
        </button>
        {pending && !removing && <Spinner className="ml-2 h-3.5 w-3.5 text-muted" />}
      </div>
      <p className="font-bold">{formatMoney(unitMinor * value)}</p>
    </div>
  );
}
