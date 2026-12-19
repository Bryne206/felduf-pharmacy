"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { addToCart } from "@/app/actions";
import { CartIcon } from "../Icons";
import Spinner from "../Spinner";

// Full-width "Add to cart" at the bottom of a product card (adds one).
export default function QuickAdd({ productId, stock, href }: { productId: string; stock: number; href: string }) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<"idle" | "added" | string>("idle");

  if (stock <= 0) {
    return (
      <button type="button" className="btn btn-ghost w-full whitespace-nowrap !px-2 !py-2 text-[13px] sm:text-sm" disabled>
        Out of stock
      </button>
    );
  }
  if (state === "added") {
    return (
      <Link href="/cart" className="btn btn-ghost w-full whitespace-nowrap !px-2 !py-2 text-[13px] text-brand sm:text-sm">
        Added · View cart
      </Link>
    );
  }
  return (
    <div>
      <button
        type="button"
        disabled={pending}
        className="btn btn-primary w-full gap-1.5 whitespace-nowrap !px-2 !py-2 text-[13px] sm:text-sm"
        onClick={() =>
          start(async () => {
            const res = await addToCart(productId, 1);
            if ("error" in res && res.error) setState(res.error);
            else {
              setState("added");
              window.dispatchEvent(new Event("cart:changed"));
            }
          })
        }
      >
        {pending ? <Spinner /> : <CartIcon className="h-4 w-4 shrink-0" />}
        {pending ? "Adding…" : "Add to cart"}
      </button>
      {state !== "idle" && (
        <p className="mt-1 text-center text-xs text-red-600" role="status">
          {state} <Link href={href} className="underline">Details</Link>
        </p>
      )}
    </div>
  );
}
