import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cancelOrder, markPaid } from "@/lib/orders";
import { verifyTransaction } from "@/lib/paystack";

// Paystack sends the customer back here after payment (or if they cancel).
// We verify with Paystack's API; we never trust the query string alone.
export async function GET(req: NextRequest) {
  const reference =
    req.nextUrl.searchParams.get("reference") ??
    req.nextUrl.searchParams.get("trxref");
  const base = req.nextUrl.origin;
  if (!reference) return NextResponse.redirect(new URL("/", base));

  try {
    const tx = await verifyTransaction(reference);

    if (tx?.status === "success") {
      await markPaid(reference, tx.amount, tx.currency);
      // Paid: now it is safe to empty the cart.
      const res = NextResponse.redirect(new URL(`/order/${reference}`, base));
      res.cookies.delete("cart");
      res.cookies.delete("cart_n");
      return res;
    }

    // Failed: free the reserved stock, keep the cart, say so.
    // "abandoned" is NOT treated as failed: Paystack reports every transaction
    // as abandoned until the customer finishes, including a mobile money prompt
    // that is still waiting. Those orders are cleaned up later by the expiry job.
    if (tx?.status === "failed") {
      const order = await db.order.findUnique({ where: { reference } });
      if (order && order.paymentStatus !== "PAID") await cancelOrder(order.id);
      return NextResponse.redirect(new URL("/cart?payment=failed", base));
    }
    if (tx?.status === "abandoned") {
      // Customer came back without finishing. Keep the order for now (a late
      // approval still counts) and keep the cart so they can simply try again.
      return NextResponse.redirect(new URL("/cart?payment=cancelled", base));
    }
  } catch (err) {
    console.error("[paystack callback]", err);
  }
  // Still waiting (for example a mobile money prompt not yet approved).
  return NextResponse.redirect(new URL(`/order/${reference}`, base));
}
