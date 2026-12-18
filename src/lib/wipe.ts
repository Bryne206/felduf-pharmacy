import type { Prisma } from "@prisma/client";
import { db } from "./db";

type Allocation = { batchId: string; qty: number };

export type WipeScope = "orders" | "unpaid-orders" | "quotes";

// Deletes orders and/or quote requests. Stock reserved by orders that were not
// cancelled is put back first. Prescription files stay in storage.
export async function wipe(scopes: WipeScope[]) {
  const result = { orders: 0, quotes: 0 };
  const orderWhere: Prisma.OrderWhereInput | null = scopes.includes("orders")
    ? {}
    : scopes.includes("unpaid-orders")
      ? { OR: [{ paymentStatus: "UNPAID" }, { status: "CANCELLED" }] }
      : null;

  await db.$transaction(
    async (tx) => {
      if (orderWhere) {
        const orders = await tx.order.findMany({ where: orderWhere, include: { items: true } });
        for (const o of orders) {
          if (o.status === "CANCELLED") continue; // its stock was already returned
          for (const item of o.items) {
            for (const a of (item.allocations ?? []) as unknown as Allocation[]) {
              await tx.batch.updateMany({ where: { id: a.batchId }, data: { quantity: { increment: a.qty } } });
            }
          }
        }
        const del = await tx.order.deleteMany({ where: { id: { in: orders.map((o) => o.id) } } });
        result.orders = del.count;
      }
      if (scopes.includes("quotes")) {
        result.quotes = (await tx.quoteRequest.deleteMany({})).count;
      }
    },
    { timeout: 120_000 },
  );
  return result;
}
