import { NextRequest, NextResponse } from "next/server";
import { markPaid } from "@/lib/orders";
import { validWebhookSignature } from "@/lib/paystack";

// Set this URL in the Paystack dashboard: https://YOUR-DOMAIN/api/paystack/webhook
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!validWebhookSignature(raw, req.headers.get("x-paystack-signature"))) {
    return new NextResponse("Invalid signature", { status: 401 });
  }

  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    return new NextResponse("Bad request", { status: 400 });
  }
  if (event.event === "charge.success" && event.data?.reference) {
    await markPaid(event.data.reference, event.data.amount, event.data.currency);
  }
  return NextResponse.json({ received: true });
}
