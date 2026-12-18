import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { expireStaleOrders } from "@/lib/orders";

export const dynamic = "force-dynamic";

// Called by Vercel Cron (see vercel.json). Vercel sends
// "Authorization: Bearer <CRON_SECRET>" when CRON_SECRET is set in the project.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const got = req.headers.get("authorization") ?? "";
  const want = `Bearer ${secret}`;
  if (!secret || got.length !== want.length || !timingSafeEqual(Buffer.from(got), Buffer.from(want))) {
    return new NextResponse("Unauthorized", { status: 401 });
  }
  const result = await expireStaleOrders();
  return NextResponse.json(result);
}
