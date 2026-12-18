import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { currentStaff } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { toCsv } from "@/lib/csv";

export const dynamic = "force-dynamic";

const cedis = (minor: number | null | undefined) => (minor == null ? "" : (minor / 100).toFixed(2));

// Downloads records as CSV. Owners only, because the files contain customer details.
//   /admin/export/orders?from=2026-01-01&to=2026-12-31
//   /admin/export/order-items   /admin/export/quotes
export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const staff = await currentStaff();
  if (!staff) return new NextResponse("Unauthorized", { status: 401 });
  if (staff.role !== "OWNER") return new NextResponse("Only an owner can export records.", { status: 403 });

  const { kind } = await params;
  const url = new URL(req.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const createdAt: Prisma.DateTimeFilter = {};
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) createdAt.gte = new Date(`${from}T00:00:00Z`);
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) createdAt.lte = new Date(`${to}T23:59:59.999Z`);
  const range = Object.keys(createdAt).length ? { createdAt } : {};

  let csv: string;
  if (kind === "orders") {
    const orders = await db.order.findMany({ where: range, orderBy: { createdAt: "asc" }, include: { zone: true, items: true } });
    csv = toCsv(
      ["Reference", "Placed", "Status", "Payment method", "Payment", "Paid at", "Customer", "Phone", "Email", "Address", "Delivery area", "Items", "Subtotal (GHS)", "Delivery (GHS)", "Total (GHS)", "Prescription", "Notes", "Has account"],
      orders.map((o) => [
        o.reference, o.createdAt, o.status, o.paymentMethod, o.paymentStatus, o.paidAt, o.customerName, o.phone, o.email,
        o.address, o.zone.name, o.items.map((i) => `${i.name} x${i.quantity}`).join("; "),
        cedis(o.subtotalMinor), cedis(o.deliveryMinor), cedis(o.totalMinor), o.prescriptionFile ? "yes" : "no", o.notes, o.customerId ? "yes" : "no",
      ]),
    );
  } else if (kind === "order-items") {
    const items = await db.orderItem.findMany({
      where: { order: range },
      include: { order: { select: { reference: true, createdAt: true, status: true, paymentStatus: true } } },
      orderBy: { order: { createdAt: "asc" } },
    });
    csv = toCsv(
      ["Order reference", "Placed", "Order status", "Payment", "Product", "Quantity", "Unit price (GHS)", "Line total (GHS)"],
      items.map((i) => [
        i.order.reference, i.order.createdAt, i.order.status, i.order.paymentStatus, i.name, i.quantity,
        cedis(i.unitPriceMinor), cedis(i.unitPriceMinor * i.quantity),
      ]),
    );
  } else if (kind === "quotes") {
    const quotes = await db.quoteRequest.findMany({ where: range, orderBy: { createdAt: "asc" }, include: { product: { select: { name: true } } } });
    csv = toCsv(
      ["Received", "Status", "Name", "Organisation", "Phone", "Email", "Product", "Quantity", "Message"],
      quotes.map((q) => [q.createdAt, q.status, q.name, q.organisation, q.phone, q.email, q.product?.name, q.quantity, q.message]),
    );
  } else {
    return new NextResponse("Not found", { status: 404 });
  }

  await audit(staff, "data.export", kind, { from, to });
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="felduf-${kind}-${stamp}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
