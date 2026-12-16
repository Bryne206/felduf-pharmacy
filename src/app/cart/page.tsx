import Link from "next/link";
import { getCartLines } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import ProductImage from "@/components/ProductImage";
import { setCartQty } from "../actions";

export const metadata = { title: "Your cart" };
export const dynamic = "force-dynamic";

export default async function CartPage() {
  const { lines, subtotalMinor } = await getCartLines();

  if (lines.length === 0) {
    return (
      <div className="wrap page cart-empty">
        <h1>Your cart is empty</h1>
        <p>Add some products to get started.</p>
        <Link href="/shop" className="btn btn--primary">Browse products</Link>
      </div>
    );
  }

  const blocked = lines.some((l) => !l.available);

  return (
    <div className="wrap page">
      <h1>Your cart</h1>

      <div className="cart-layout">
        <ul className="cart-lines">
          {lines.map(({ product, qty, available, stock, lineMinor }) => (
            <li key={product.id} className="cart-line">
              <div className="cart-line__thumb">
                <ProductImage src={product.imageUrl} alt={product.name} kind={product.kind} />
              </div>
              <div className="cart-line__body">
                <Link href={`/product/${product.slug}`} className="cart-line__name">
                  {product.name}
                </Link>
                <p className="muted small">
                  {formatMoney(product.priceMinor)} each
                  {product.requiresPrescription && " · Prescription required"}
                </p>
                {!available && (
                  <p className="small" style={{ marginTop: "0.25rem", color: "var(--danger)", fontWeight: 600 }}>
                    {stock > 0 ? `Only ${stock} available — please reduce the quantity.` : "Out of stock — please remove."}
                  </p>
                )}
                <div className="cart-line__foot">
                  <div className="cart-line__controls">
                    <div className="stepper stepper--small">
                      <form action={setCartQty.bind(null, product.id, qty - 1)}>
                        <button aria-label="Decrease">−</button>
                      </form>
                      <output>{qty}</output>
                      <form action={setCartQty.bind(null, product.id, qty + 1)}>
                        <button aria-label="Increase">+</button>
                      </form>
                    </div>
                    <form action={setCartQty.bind(null, product.id, 0)}>
                      <button className="link-button">Remove</button>
                    </form>
                  </div>
                  <p className="price">{formatMoney(lineMinor)}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="box summary">
          <h2>Summary</h2>
          <dl className="rows">
            <div>
              <dt className="muted">Subtotal</dt>
              <dd><strong>{formatMoney(subtotalMinor)}</strong></dd>
            </div>
            <div>
              <dt className="muted">Delivery</dt>
              <dd className="muted">Calculated at checkout</dd>
            </div>
          </dl>
          {blocked ? (
            <button className="btn btn--primary btn--block" disabled>Fix stock issues to continue</button>
          ) : (
            <Link href="/checkout" className="btn btn--primary btn--large btn--block">Checkout</Link>
          )}
          <Link href="/shop" className="summary__link">Continue shopping</Link>
        </aside>
      </div>
    </div>
  );
}
