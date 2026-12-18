import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { config } from "@/lib/config";
import { getCartLines } from "@/lib/cart";
import { paystackConfigured } from "@/lib/paystack";
import CheckoutForm from "@/components/CheckoutForm";
import { currentCustomer } from "@/lib/customerAuth";

export const metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const { lines, subtotalMinor } = await getCartLines();
  if (lines.length === 0) redirect("/cart");

  const me = await currentCustomer();
  const zones = await db.deliveryZone.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return (
    <div className="container-page py-10">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h1 className="text-3xl font-semibold sm:text-4xl">Checkout</h1>
        {me ? (
          <p className="text-sm text-muted">Signed in as <span className="font-medium text-ink">{me.email}</span></p>
        ) : (
          <p className="text-sm text-muted">
            Have an account?{" "}
            <Link href="/account/login?next=/checkout" className="font-semibold text-brand hover:underline">Sign in</Link>{" "}
            for faster checkout, or continue as a guest.
          </p>
        )}
      </div>
      {zones.length === 0 ? (
        <p className="mt-6 text-muted">
          Delivery areas haven&apos;t been set up yet. Please{" "}
          <Link href="/quote" className="underline">contact us</Link> to order.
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
          prefill={
            me
              ? { name: me.name, phone: me.phone, email: me.email, address: me.address ?? "", zoneId: me.zoneId ?? "" }
              : undefined
          }
        />
      )}
    </div>
  );
}
