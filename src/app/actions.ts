"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { config } from "@/lib/config";
import { stockOf } from "@/lib/stock";
import { clearCart, getCartLines, readCart, writeCart } from "@/lib/cart";
import { cookies, headers } from "next/headers";
import { cancelOrder, createOrder, deliveryFee, maybeExpireStaleOrders } from "@/lib/orders";
import { initializeTransaction, paystackConfigured, verifyTransaction } from "@/lib/paystack";
import { grantOrderAccessNow } from "@/lib/orderAccess";
import { currentCustomer } from "@/lib/customerAuth";
import { savePrescription } from "@/lib/storage";
import { sendQuoteEmail } from "@/lib/mail";
import { allow } from "@/lib/ratelimit";

export type FormState = {
  error?: string;
  ok?: boolean;
  // Paystack checkout page. The browser goes there itself (a full page load),
  // so coming back from Paystack (Cancel or Back) loads our pages cleanly.
  payUrl?: string;
  // What the customer typed, sent back on errors so the form doesn't empty itself.
  values?: Record<string, string>;
  // Changes on every attempt, so the form re-fills with `values`.
  attempt?: number;
};

function typed(formData: FormData, keys: string[]) {
  const out: Record<string, string> = {};
  for (const k of keys) {
    const v = formData.get(k);
    if (typeof v === "string") out[k] = v.slice(0, 2000);
  }
  return out;
}

/* ---------- Cart ---------- */

export async function addToCart(productId: string, qty: number) {
  const product = await db.product.findFirst({
    where: { id: productId, published: true, quoteOnly: false },
    include: { batches: true },
  });
  if (!product) return { error: "This product cannot be added to the cart." };

  const stock = stockOf(product.batches);
  const cart = await readCart();
  const existing = cart.find((i) => i.id === productId);
  const wanted = Math.max(1, Math.floor(qty)) + (existing?.qty ?? 0);
  if (wanted > stock) {
    return { error: stock > 0 ? `Only ${stock} in stock.` : "Out of stock." };
  }
  if (existing) existing.qty = wanted;
  else cart.push({ id: productId, qty: wanted });
  await writeCart(cart);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setCartQty(productId: string, qty: number) {
  const cart = (await readCart())
    .map((i) => (i.id === productId ? { ...i, qty: Math.floor(qty) } : i))
    .filter((i) => i.qty > 0);
  await writeCart(cart);
  revalidatePath("/", "layout");
}

/* ---------- Checkout ---------- */

const checkoutSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name."),
  phone: z.string().trim().min(9, "Please enter a valid phone number."),
  email: z.string().trim().email("Please enter a valid email address."),
  address: z.string().trim().min(5, "Please enter a delivery address."),
  zoneId: z.string().min(1, "Please choose a delivery area."),
  paymentMethod: z.enum(["PAYSTACK", "PAY_ON_DELIVERY", "BANK_TRANSFER"]),
  notes: z.string().trim().max(500).optional(),
});

const CHECKOUT_FIELDS = ["name", "phone", "email", "address", "zoneId", "paymentMethod", "notes"];

export async function placeOrder(prev: FormState, formData: FormData): Promise<FormState> {
  const result = await placeOrderInner(formData);
  return {
    ...result,
    values: result.error ? typed(formData, CHECKOUT_FIELDS) : undefined,
    attempt: (prev.attempt ?? 0) + 1,
  };
}

// If this browser left an unpaid online order behind (closed the Paystack page),
// release its stock before placing a new one.
async function releaseAbandonedOrder() {
  const ref = (await cookies()).get("pending_ref")?.value;
  if (!ref) return;
  try {
    const old = await db.order.findUnique({ where: { reference: ref } });
    if (!old || old.paymentStatus === "PAID" || old.status !== "PENDING_PAYMENT" || old.paymentMethod !== "PAYSTACK") return;
    const tx = await verifyTransaction(ref);
    if (tx && tx.status !== "abandoned" && tx.status !== "failed") return; // might still be paid
    await cancelOrder(old.id);
  } catch (err) {
    console.error("[release abandoned order]", err);
  }
}

// The address the customer is using right now (live domain, or a Vercel
// preview), so Paystack sends them back to the same site. Falls back to SITE_URL.
async function currentOrigin() {
  // Live site: always the real address, never a per-deployment vercel.app one.
  if (process.env.VERCEL_ENV === "production" && process.env.SITE_URL) return config.siteUrl;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return config.siteUrl;
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

async function placeOrderInner(formData: FormData): Promise<FormState> {
  // Only signed-in customers can order, so every order shows up in an account.
  const customer = await currentCustomer();
  if (!customer) return { error: "Please sign in to place your order. Your cart is saved." };
  if (!(await allow("checkout", 10, 10 * 60))) {
    return { error: "Too many attempts. Please wait a few minutes and try again." };
  }
  const parsed = checkoutSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone"),
    // Receipts go to the account's email.
    email: customer.email,
    address: formData.get("address"),
    zoneId: formData.get("zoneId"),
    paymentMethod: formData.get("paymentMethod"),
    notes: formData.get("notes") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const data = parsed.data;

  const { lines, subtotalMinor } = await getCartLines();
  if (!lines.length) return { error: "Your cart is empty." };
  const short = lines.find((l) => !l.available);
  if (short) {
    return { error: `${short.product.name} no longer has enough stock. Please update your cart.` };
  }

  const zone = await db.deliveryZone.findFirst({
    where: { id: data.zoneId, active: true },
  });
  if (!zone) return { error: "Please choose a valid delivery area." };
  const deliveryMinor = deliveryFee(zone, subtotalMinor);
  const totalMinor = subtotalMinor + deliveryMinor;

  if (data.paymentMethod === "PAY_ON_DELIVERY" && totalMinor > config.podMaxMinor) {
    return {
      error:
        "Pay on delivery is only available for smaller orders. Please pay online or by bank transfer.",
    };
  }
  if (data.paymentMethod === "PAYSTACK" && !paystackConfigured()) {
    return { error: "Online payment is not available right now. Please choose another method." };
  }

  // Prescription-only products need an uploaded prescription.
  let prescriptionFile: string | undefined;
  const needsRx = lines.some((l) => l.product.requiresPrescription);
  const file = formData.get("prescription");
  if (file instanceof File && file.size > 0) {
    const saved = await savePrescription(file);
    if ("error" in saved) return { error: saved.error };
    prescriptionFile = saved.name;
  } else if (needsRx) {
    return { error: "Your cart has prescription-only medicines. Please upload your prescription." };
  }

  await maybeExpireStaleOrders();
  if (data.paymentMethod === "PAYSTACK") await releaseAbandonedOrder();

  let order;
  try {
    order = await createOrder({
      customerId: customer.id,
      customerName: data.name,
      phone: data.phone,
      email: data.email,
      address: data.address,
      notes: data.notes,
      zoneId: zone.id,
      paymentMethod: data.paymentMethod,
      prescriptionFile,
      deliveryMinor,
      lines: lines.map((l) => ({
        productId: l.product.id,
        name: l.product.name,
        unitPriceMinor: l.product.priceMinor,
        qty: l.qty,
      })),
    });
  } catch (err) {
    if (err instanceof Error && err.message === "INSUFFICIENT_STOCK") {
      return { error: "Sorry, an item just went out of stock. Please review your cart." };
    }
    console.error(err);
    return { error: "Something went wrong placing your order. Please try again." };
  }

  // This browser may see the full order page (address, email).
  await grantOrderAccessNow(order.reference);

  // First order: remember the delivery address on the account for next time.
  if (!customer.address) {
    await db.customer
      .update({ where: { id: customer.id }, data: { address: data.address, zoneId: zone.id } })
      .catch(() => {});
  }

  // Card / mobile money: keep the cart until the payment really succeeds,
  // so a failed or cancelled payment doesn't lose the customer's items.
  if (data.paymentMethod !== "PAYSTACK") await clearCart();
  else {
    (await cookies()).set("pending_ref", order.reference, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });
  }

  if (data.paymentMethod === "PAYSTACK") {
    try {
      const tx = await initializeTransaction({
        email: order.email,
        amountMinor: order.totalMinor,
        reference: order.reference,
        callbackUrl: `${await currentOrigin()}/api/paystack/callback`,
        cancelUrl: `${await currentOrigin()}/api/paystack/callback?reference=${encodeURIComponent(order.reference)}`,
      });
      return { ok: true, payUrl: tx.authorization_url };
    } catch (err) {
      // redirect() throws a special error that must be re-thrown
      if (err instanceof Error && err.message === "NEXT_REDIRECT") throw err;
      if (typeof err === "object" && err && "digest" in err) throw err;
      console.error(err);
      // Payment could not start: release the reserved stock and keep the cart,
      // so the customer can simply try again.
      await cancelOrder(order.id).catch((e) => console.error(e));
      return {
        error:
          "We couldn't start the online payment. Your cart is still here, so please try again or choose another payment method.",
      };
    }
  }

  redirect(`/order/${order.reference}`);
}

/* ---------- Quote requests ---------- */

const quoteSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name."),
  organisation: z.string().trim().max(120).optional(),
  phone: z.string().trim().min(9, "Please enter a valid phone number."),
  email: z.string().trim().email().optional().or(z.literal("")),
  message: z.string().trim().min(5, "Please tell us what you need."),
  quantity: z.coerce.number().int().positive().optional(),
  productId: z.string().optional(),
});

const QUOTE_FIELDS = ["name", "organisation", "phone", "email", "message", "quantity", "productId"];

export async function submitQuote(prev: FormState, formData: FormData): Promise<FormState> {
  const result = await submitQuoteInner(formData);
  return {
    ...result,
    values: result.error ? typed(formData, QUOTE_FIELDS) : undefined,
    attempt: (prev.attempt ?? 0) + 1,
  };
}

async function submitQuoteInner(formData: FormData): Promise<FormState> {
  if (!(await allow("quote", 5, 10 * 60))) {
    return { error: "Too many requests. Please wait a few minutes and try again." };
  }
  const parsed = quoteSchema.safeParse({
    name: formData.get("name"),
    organisation: formData.get("organisation") || undefined,
    phone: formData.get("phone"),
    email: formData.get("email") || "",
    message: formData.get("message"),
    quantity: formData.get("quantity") || undefined,
    productId: formData.get("productId") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  await db.quoteRequest.create({
    data: {
      name: d.name,
      organisation: d.organisation,
      phone: d.phone,
      email: d.email || undefined,
      message: d.message,
      quantity: d.quantity,
      productId: d.productId || undefined,
    },
  });

  const product = d.productId
    ? await db.product.findUnique({ where: { id: d.productId }, select: { name: true } })
    : null;
  await sendQuoteEmail({
    name: d.name,
    organisation: d.organisation,
    phone: d.phone,
    email: d.email,
    message: d.message,
    quantity: d.quantity,
    productName: product?.name,
  });
  return { ok: true };
}
