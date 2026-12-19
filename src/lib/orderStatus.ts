import type { OrderStatus } from "@prisma/client";

// Shopper-facing words for each order status.
export const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PAID: "Paid",
  PROCESSING: "Being prepared",
  OUT_FOR_DELIVERY: "On the way",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const STATUS_DOT: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "bg-amber-400",
  PAID: "bg-brand",
  PROCESSING: "bg-blue-500",
  OUT_FOR_DELIVERY: "bg-purple-500",
  DELIVERED: "bg-green-500",
  CANCELLED: "bg-slate-300",
};

export const OPEN_STATUSES: OrderStatus[] = ["PENDING_PAYMENT", "PAID", "PROCESSING", "OUT_FOR_DELIVERY"];
