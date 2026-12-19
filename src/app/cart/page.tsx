import Link from "next/link";
import { getCartLines } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import ProductImage from "@/components/ProductImage";
import { whatsappLink } from "@/lib/config";
import CartLineControls from "@/components/CartLineControls";
import { currentCustomer } from "@/lib/customerAuth";

export const metadata = { title: "Your cart" };
export const dynamic = "force-dynamic";

function PaymentNotice({ kind }: { kind?: string }) {
  if (kind === "cancelled") {
    return (
      <p role="status" className="mb-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
        Your payment wasn&apos;t completed. Your items are still in your cart, so you can
        try again whenever you&apos;re ready. If you already approved a mobile money prompt,
        we&apos;ll update your order automatically.
      </p>
    );
  }
  if (kind !== "failed") return null;
  return (
    <p role="alert" className="mb-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
      Your payment didn&apos;t go through, so no order was placed. Your items are
      still in your cart. You can try again, or{" "}
      <a className="underline" href={whatsappLink("Hello, my payment did not go through and I need help.")}>
        message us on WhatsApp
      </a>{" "}
      if money left your account.
    </p>
  );
}

export default async function CartPage({
  searchParams,
}: {
  searchParams: Promise<{ payment?: string }>;
}) {
  const { payment } = await searchParams;
  const [{ lines, subtotalMinor }, me] = await Promise.all([getCartLines(), currentCustomer()]);
  const signedIn = Boolean(me);

  if (lines.length === 0) {
    return (
      <div className="container-page py-24 text-center">
        <PaymentNotice kind={payment} />
        <h1 className="text-3xl font-semibold">Your cart is empty</h1>
        <p className="mt-2 text-muted">Add some products to get started.</p>
        <Link href="/shop" className="btn btn-primary mt-6">Browse products</Link>
      </div>
    );
  }

  const blocked = lines.some((l) => !l.available);

  return (
    <div className="container-page py-10">
      <PaymentNotice kind={payment} />
      <h1 className="text-3xl font-semibold sm:text-4xl">Your cart</h1>

      <div className="mt-6 grid gap-6 lg:mt-8 lg:grid-cols-[1fr_340px] lg:gap-8">
        <ul className="space-y-4">
          {lines.map(({ product, qty, available, stock }) => (
            <li key={product.id} className="card flex gap-3 p-3 sm:gap-4 sm:p-4">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-white p-1.5 sm:h-24 sm:w-24">
                <ProductImage src={product.imageUrl} alt={product.name} kind={product.kind} />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <Link href={`/product/${product.slug}`} className="font-semibold hover:text-brand">
                  {product.name}
                </Link>
                <p className="text-sm text-muted">
                  {formatMoney(product.priceMinor)} each
                  {product.requiresPrescription && " · Prescription required"}
                </p>
                {!available && (
                  <p className="mt-1 text-sm font-medium text-red-600">
                    {stock > 0 ? `Only ${stock} available — please reduce the quantity.` : "Out of stock — please remove."}
                  </p>
                )}
                <CartLineControls
                  productId={product.id}
                  qty={qty}
                  stock={stock}
                  unitMinor={product.priceMinor}
                />
              </div>
            </li>
          ))}
        </ul>

        <aside className="card h-fit p-5 sm:p-6">
          <h2 className="text-xl font-semibold">Summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="font-semibold">{formatMoney(subtotalMinor)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Delivery</dt>
              <dd className="text-muted">Calculated at checkout</dd>
            </div>
          </dl>
          {blocked ? (
            <button className="btn btn-primary mt-6 w-full" disabled>Fix stock issues to continue</button>
          ) : (
            <Link href="/checkout" className="btn btn-primary mt-6 w-full">Checkout</Link>
          )}
          {!signedIn && !blocked && (
            <p className="mt-2 text-center text-xs text-muted">You&apos;ll sign in or create an account first.</p>
          )}
          <Link href="/shop" className="mt-3 block text-center text-sm text-muted hover:text-brand">
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  );
}
