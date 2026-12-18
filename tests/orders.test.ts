import { beforeEach, describe, expect, it, vi } from "vitest";

// ---- A tiny in-memory stand-in for the parts of Prisma these functions use ----
type Batch = { id: string; productId: string; quantity: number; expiryDate: Date | null };
type Item = { id: string; productId: string; quantity: number; allocations: unknown };
type Order = {
  id: string; reference: string; status: string; paymentStatus: string;
  totalMinor: number; paidAt: Date | null; items: Item[];
};

const state = { batches: [] as Batch[], orders: [] as Order[] };

function makeTx() {
  return {
    batch: {
      findMany: async ({ where }: { where: { productId: string } }) =>
        state.batches
          .filter((b) => b.productId === where.productId && b.quantity > 0 && (!b.expiryDate || b.expiryDate > new Date()))
          .sort((a, b) => (a.expiryDate?.getTime() ?? Infinity) - (b.expiryDate?.getTime() ?? Infinity)),
      updateMany: async ({ where, data }: { where: { id: string; quantity?: { gte: number } }; data: { quantity: { decrement?: number; increment?: number } } }) => {
        const b = state.batches.find((x) => x.id === where.id);
        if (!b) return { count: 0 };
        if (where.quantity && b.quantity < where.quantity.gte) return { count: 0 };
        b.quantity += (data.quantity.increment ?? 0) - (data.quantity.decrement ?? 0);
        return { count: 1 };
      },
    },
    order: {
      findUnique: async ({ where }: { where: { id?: string; reference?: string } }) =>
        state.orders.find((o) => o.id === where.id || o.reference === where.reference) ?? null,
      findUniqueOrThrow: async ({ where }: { where: { id: string } }) => state.orders.find((o) => o.id === where.id)!,
      updateMany: async ({ where, data }: { where: { id: string; paymentStatus: string }; data: Partial<Order> }) => {
        const o = state.orders.find((x) => x.id === where.id && x.paymentStatus === where.paymentStatus);
        if (!o) return { count: 0 };
        Object.assign(o, data);
        return { count: 1 };
      },
      update: async ({ where, data }: { where: { id: string }; data: Partial<Order> }) => {
        const o = state.orders.find((x) => x.id === where.id)!;
        Object.assign(o, data);
        return o;
      },
    },
    orderItem: {
      update: async ({ where, data }: { where: { id: string }; data: { allocations: unknown } }) => {
        for (const o of state.orders) for (const i of o.items) if (i.id === where.id) i.allocations = data.allocations;
      },
    },
    $executeRaw: async () => 0,
  };
}

const tx = makeTx();
const sendOrderEmail = vi.fn();
const sendAdminAlert = vi.fn();

vi.mock("@/lib/db", () => ({
  db: { ...tx, $transaction: async (fn: (t: unknown) => unknown) => fn(tx) },
}));
vi.mock("@/lib/mail", () => ({ sendOrderEmail, sendAdminAlert }));
vi.mock("@/lib/paystack", () => ({ paystackConfigured: () => false, verifyTransaction: vi.fn() }));

const { allocateStock } = await import("@/lib/stock");
const { markPaid, cancelOrder } = await import("@/lib/orders");

beforeEach(() => {
  sendOrderEmail.mockReset();
  sendAdminAlert.mockReset();
  state.batches = [
    { id: "late", productId: "p1", quantity: 10, expiryDate: new Date(Date.now() + 90 * 864e5) },
    { id: "soon", productId: "p1", quantity: 3, expiryDate: new Date(Date.now() + 10 * 864e5) },
    { id: "old", productId: "p1", quantity: 50, expiryDate: new Date(Date.now() - 864e5) },
  ];
  state.orders = [];
});

describe("allocateStock", () => {
  it("takes from the batch that expires first and skips expired ones", async () => {
    const a = await allocateStock(tx as never, "p1", 5);
    expect(a).toEqual([{ batchId: "soon", qty: 3 }, { batchId: "late", qty: 2 }]);
    expect(state.batches.find((b) => b.id === "old")!.quantity).toBe(50);
  });
  it("throws when there is not enough", async () => {
    await expect(allocateStock(tx as never, "p1", 14)).rejects.toThrow("INSUFFICIENT_STOCK");
  });
});

function order(over: Partial<Order> = {}): Order {
  const o: Order = {
    id: "o1", reference: "ORD-1", status: "PENDING_PAYMENT", paymentStatus: "UNPAID",
    totalMinor: 1000, paidAt: null,
    items: [{ id: "i1", productId: "p1", quantity: 2, allocations: [{ batchId: "soon", qty: 2 }] }],
    ...over,
  };
  state.orders.push(o);
  return o;
}

describe("markPaid", () => {
  it("marks a pending order paid and emails once, even if called twice", async () => {
    const o = order();
    await markPaid("ORD-1", 1000, "GHS");
    await markPaid("ORD-1", 1000, "GHS");
    expect(o.paymentStatus).toBe("PAID");
    expect(o.status).toBe("PAID");
    expect(sendOrderEmail).toHaveBeenCalledTimes(1);
  });
  it("ignores underpayment and the wrong currency", async () => {
    const o = order();
    await markPaid("ORD-1", 999, "GHS");
    await markPaid("ORD-1", 1000, "USD");
    expect(o.paymentStatus).toBe("UNPAID");
  });
  it("revives a cancelled order when stock is still there", async () => {
    const o = order({ status: "CANCELLED" });
    await markPaid("ORD-1", 1000, "GHS");
    expect(o.status).toBe("PAID");
    expect(o.items[0].allocations).toEqual([{ batchId: "soon", qty: 2 }]);
    expect(state.batches.find((b) => b.id === "soon")!.quantity).toBe(1);
    expect(sendAdminAlert).not.toHaveBeenCalled();
  });
  it("flags a refund when a cancelled order is paid but stock is gone", async () => {
    state.batches.forEach((b) => (b.quantity = 0));
    const o = order({ status: "CANCELLED" });
    await markPaid("ORD-1", 1000, "GHS");
    expect(o.paymentStatus).toBe("PAID");
    expect(o.status).toBe("CANCELLED");
    expect(sendAdminAlert).toHaveBeenCalledTimes(1);
  });
});

describe("cancelOrder", () => {
  it("puts reserved stock back once", async () => {
    order();
    await cancelOrder("o1");
    await cancelOrder("o1");
    expect(state.batches.find((b) => b.id === "soon")!.quantity).toBe(5);
  });
});
