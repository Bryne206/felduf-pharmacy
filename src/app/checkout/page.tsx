import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { config } from "@/lib/config";
import { getCartLines } from "@/lib/cart";
import { paystackConfigured } from "@/lib/paystack";
import CheckoutForm from "@/components/CheckoutForm";

export const metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const { lines, subtotalMinor } = await getCartLines();
  if (lines.length === 0) redirect("/cart");

  const zones = await db.deliveryZone.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return (
    <div className="wrap page">
      <h1>Checkout</h1>
      {zones.length === 0 ? (
        <p className="muted" style={{ marginTop: "1.5rem" }}>
          Delivery areas haven&apos;t been set up yet. Please{" "}
          <Link href="/quote" className="text-link">contact us</Link> to order.
        </p>
      ) : (
        <CheckoutForm
          zones={zones.map((z) => ({
            id: z.id,
            name: z.name,
            feeMinor: z.feeMinor,
            freeOverMinor: z.freeOverMinor,
          }))}
          lines={lines.map((l) => ({
            name: l.product.name,
            qty: l.qty,
            lineMinor: l.lineMinor,
          }))}
          subtotalMinor={subtotalMinor}
          needsPrescription={lines.some((l) => l.product.requiresPrescription)}
          podMaxMinor={config.podMaxMinor}
          paystackEnabled={paystackConfigured()}
          bankEnabled={Boolean(config.bank.accountNumber)}
        />
      )}
    </div>
  );
}
