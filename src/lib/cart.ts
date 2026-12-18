import { cookies } from "next/headers";
import { db } from "./db";
import { stockOf } from "./stock";

type CartItem = { id: string; qty: number };

export async function readCart(): Promise<CartItem[]> {
  const raw = (await cookies()).get("cart")?.value;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (i) =>
          typeof i?.id === "string" && Number.isInteger(i?.qty) && i.qty > 0,
      )
      .slice(0, 50);
  } catch {
    return [];
  }
}

// "cart_n" holds only the item count and is readable by the browser, so the
// header badge doesn't force every page to be rendered on the server.
export const CART_COUNT_COOKIE = "cart_n";

export async function writeCart(items: CartItem[]) {
  const jar = await cookies();
  const maxAge = 60 * 60 * 24 * 30;
  jar.set("cart", JSON.stringify(items), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  jar.set(CART_COUNT_COOKIE, String(items.reduce((n, i) => n + i.qty, 0)), {
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

export async function clearCart() {
  const jar = await cookies();
  jar.delete("cart");
  jar.delete(CART_COUNT_COOKIE);
}

export async function getCartCount() {
  const items = await readCart();
  return items.reduce((n, i) => n + i.qty, 0);
}

export async function getCartLines() {
  const items = await readCart();
  if (!items.length) return { lines: [], subtotalMinor: 0 };

  const products = await db.product.findMany({
    where: { id: { in: items.map((i) => i.id) }, published: true },
    include: { batches: true },
  });

  const lines = items.flatMap((i) => {
    const product = products.find((p) => p.id === i.id);
    if (!product || product.quoteOnly) return [];
    const stock = stockOf(product.batches);
    return [
      {
        product,
        qty: i.qty,
        stock,
        available: stock >= i.qty,
        lineMinor: product.priceMinor * i.qty,
      },
    ];
  });

  return {
    lines,
    subtotalMinor: lines.reduce((s, l) => s + l.lineMinor, 0),
  };
}
