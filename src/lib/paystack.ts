import { createHmac, timingSafeEqual } from "node:crypto";

const BASE = "https://api.paystack.co";

function key() {
  const k = process.env.PAYSTACK_SECRET_KEY;
  if (!k) throw new Error("PAYSTACK_NOT_CONFIGURED");
  return k;
}

export function paystackConfigured() {
  return Boolean(process.env.PAYSTACK_SECRET_KEY);
}

export async function initializeTransaction(args: {
  email: string;
  amountMinor: number;
  reference: string;
  callbackUrl: string;
  cancelUrl?: string;
}) {
  const res = await fetch(`${BASE}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: args.email,
      amount: args.amountMinor, // Paystack expects the minor unit (pesewas)
      currency: "GHS",
      reference: args.reference,
      callback_url: args.callbackUrl,
      // Where Paystack sends the customer if they press "Cancel payment".
      ...(args.cancelUrl && { metadata: { cancel_action: args.cancelUrl } }),
    }),
  });
  const json = await res.json();
  if (!res.ok || !json.status) {
    throw new Error(json.message ?? "Paystack initialize failed");
  }
  return json.data as { authorization_url: string; reference: string };
}

export async function verifyTransaction(reference: string) {
  const res = await fetch(
    `${BASE}/transaction/verify/${encodeURIComponent(reference)}`,
    { headers: { Authorization: `Bearer ${key()}` }, cache: "no-store" },
  );
  const json = await res.json();
  if (!res.ok || !json.status) return null;
  return json.data as { status: string; amount: number; currency: string; reference: string };
}

export function validWebhookSignature(rawBody: string, signature: string | null) {
  if (!signature) return false;
  const expected = createHmac("sha512", key()).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
