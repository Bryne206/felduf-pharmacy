import { randomBytes } from "node:crypto";
import type { PaymentMethod, Prisma } from "@prisma/client";
import { db } from "./db";
import { allocateStock, restoreStock, type Allocation } from "./stock";
import { sendAdminAlert, sendOrderEmail } from "./mail";
import { paystackConfigured, verifyTransaction } from "./paystack";

export function newReference() {
  return `ORD-${randomBytes(6).toString("hex").toUpperCase()}`;
}

export function deliveryFee(
  zone: { feeMinor: number; freeOverMinor: number | null },
  subtotalMinor: number,
) {
  return zone.freeOverMinor != null && subtotalMinor >= zone.freeOverMinor
    ? 0
    : zone.feeMinor;
}

type NewOrder = {
  customerName: string;
  phone: string;
  email: string;
  address: string;
  notes?: string;
  zoneId: string;
  paymentMethod: PaymentMethod;
  prescriptionFile?: string;
  customerId?: string;
  deliveryMinor: number;
  lines: { productId: string; name: string; unitPriceMinor: number; qty: number }[];
};

// Creates the order and reserves stock atomically (first-expiry-first-out).
export async function createOrder(input: NewOrder) {
  const subtotalMinor = input.lines.reduce(
    (s, l) => s + l.unitPriceMinor * l.qty,
    0,
  );
  const reference = newReference();

  const order = await db.$transaction(async (tx) => {
    const items: Prisma.OrderItemCreateWithoutOrderInput[] = [];
    for (const l of input.lines) {
      const allocations = await allocateStock(tx, l.productId, l.qty);
      items.push({
        product: { connect: { id: l.productId } },
        name: l.name,
        unitPriceMinor: l.unitPriceMinor,
        quantity: l.qty,
        allocations: allocations as unknown as Prisma.InputJsonValue,
      });
    }
    return tx.order.create({
      data: {
        reference,
        status:
          input.paymentMethod === "PAY_ON_DELIVERY"
            ? "PROCESSING"
            : "PENDING_PAYMENT",
        paymentMethod: input.paymentMethod,
        customerName: input.customerName,
        phone: input.phone,
        email: input.email,
        address: input.address,
        notes: input.notes,
        prescriptionFile: input.prescriptionFile,
        zone: { connect: { id: input.zoneId } },
        ...(input.customerId && { customer: { connect: { id: input.customerId } } }),
        subtotalMinor,
        deliveryMinor: input.deliveryMinor,
        totalMinor: subtotalMinor + input.deliveryMinor,
        items: { create: items },
      },
      include: { items: true },
    });
  });

  // Paystack orders: no email until Paystack confirms the money (markPaid
  // sends it then), so abandoned checkouts don't email anyone. Bank transfer
  // and pay on delivery get it now, since no online payment is coming.
  if (order.paymentMethod !== "PAYSTACK") await sendOrderEmail(order, "We received your order");
  return order;
}

// Safe to call many times (webhook, callback and the expiry job can all fire).
// Only the first call that flips the order to PAID sends the email.
export async function markPaid(
  reference: string,
  paidAmountMinor?: number,
  currency?: string,
) {
  const order = await db.order.findUnique({
    where: { reference },
    include: { items: true },
  });
  if (!order || order.paymentStatus === "PAID") return order;
  if (paidAmountMinor != null && paidAmountMinor < order.totalMinor) {
    console.error(`[markPaid] ${reference}: paid ${paidAmountMinor} < total ${order.totalMinor}`);
    return order;
  }
  if (currency != null && currency !== "GHS") {
    console.error(`[markPaid] ${reference}: unexpected currency ${currency}`);
    return order;
  }

  // The order may have been cancelled (for example it expired) before the money
  // arrived. Try to reserve the stock again; if that is no longer possible, keep
  // it cancelled but record the payment and tell the pharmacy to refund.
  let needsRefund = false;
  const updated = await db.$transaction(async (tx) => {
    const flipped = await tx.order.updateMany({
      where: { id: order.id, paymentStatus: "UNPAID" },
      data: { paymentStatus: "PAID", paidAt: new Date() },
    });
    if (flipped.count === 0) return null; // someone else got here first

    if (order.status === "CANCELLED") {
      try {
        await tx.$executeRaw`SAVEPOINT realloc`;
        for (const item of order.items) {
          const allocations = await allocateStock(tx, item.productId, item.quantity);
          await tx.orderItem.update({
            where: { id: item.id },
            data: { allocations: allocations as unknown as Prisma.InputJsonValue },
          });
        }
        await tx.$executeRaw`RELEASE SAVEPOINT realloc`;
        return tx.order.update({
          where: { id: order.id },
          data: { status: "PAID" },
          include: { items: true },
        });
      } catch (err) {
        if (!(err instanceof Error && err.message === "INSUFFICIENT_STOCK")) throw err;
        await tx.$executeRaw`ROLLBACK TO SAVEPOINT realloc`;
        needsRefund = true;
        return tx.order.findUniqueOrThrow({ where: { id: order.id }, include: { items: true } });
      }
    }
    return tx.order.update({
      where: { id: order.id },
      data: { status: order.status === "PENDING_PAYMENT" ? "PAID" : order.status },
      include: { items: true },
    });
  });
  if (!updated) return db.order.findUnique({ where: { reference }, include: { items: true } });

  if (needsRefund) {
    await sendAdminAlert(
      `Refund needed – ${reference}`,
      `Order ${reference} was paid (${paidAmountMinor ?? updated.totalMinor} pesewas) after it had been cancelled, and the stock is no longer available. Please refund the customer or arrange the items.`,
    );
  } else {
    await sendOrderEmail(
      updated,
      updated.paymentMethod === "PAYSTACK" ? "Order confirmed – payment received" : "Payment received",
    );
  }
  return updated;
}

// Cancels unpaid orders that have waited too long, so their stock is released.
// Online payments: ONLINE_HOLD_MINUTES (default 120). Bank transfers:
// BANK_HOLD_HOURS (default 72). Before cancelling an online order we ask
// Paystack once more, in case its success message never reached us.
export async function expireStaleOrders(now = new Date()) {
  const onlineMinutes = Number(process.env.ONLINE_HOLD_MINUTES ?? 120);
  const bankHours = Number(process.env.BANK_HOLD_HOURS ?? 72);
  const stale = await db.order.findMany({
    where: {
      status: "PENDING_PAYMENT",
      paymentStatus: "UNPAID",
      OR: [
        { paymentMethod: "PAYSTACK", createdAt: { lt: new Date(now.getTime() - onlineMinutes * 60_000) } },
        { paymentMethod: "BANK_TRANSFER", createdAt: { lt: new Date(now.getTime() - bankHours * 3_600_000) } },
      ],
    },
    select: { id: true, reference: true, paymentMethod: true },
    take: 50,
  });

  let cancelled = 0;
  let paid = 0;
  for (const o of stale) {
    try {
      if (o.paymentMethod === "PAYSTACK" && paystackConfigured()) {
        const tx = await verifyTransaction(o.reference);
        if (tx?.status === "success") {
          await markPaid(o.reference, tx.amount, tx.currency);
          paid++;
          continue;
        }
        // Still in progress at Paystack: leave it for the next run.
        if (tx && ["ongoing", "pending", "processing", "queued"].includes(tx.status)) continue;
      }
      await cancelOrder(o.id);
      cancelled++;
    } catch (err) {
      console.error("[expire orders]", o.reference, err);
    }
  }
  return { checked: stale.length, cancelled, paid };
}

// Runs the expiry at most every few minutes, from busy pages, so it works even
// on plans where Vercel Cron only runs once a day.
let lastSweep = 0;
export async function maybeExpireStaleOrders() {
  if (Date.now() - lastSweep < 5 * 60_000) return;
  lastSweep = Date.now();
  try {
    await expireStaleOrders();
  } catch (err) {
    console.error("[expire orders]", err);
  }
}

export async function cancelOrder(orderId: string) {
  await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order || order.status === "CANCELLED") return;
    for (const item of order.items) {
      const allocations = (item.allocations ?? []) as unknown as Allocation[];
      await restoreStock(tx, allocations);
    }
    await tx.order.update({
      where: { id: orderId },
      data: { status: "CANCELLED" },
    });
  });
}
