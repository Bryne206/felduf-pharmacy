import Link from "next/link";
import type { OrderStatus } from "@prisma/client";
import { formatMoney } from "@/lib/money";
import { STATUS_DOT, STATUS_LABEL } from "@/lib/orderStatus";

export type OrderRow = {
  id: string;
  reference: string;
  status: OrderStatus;
  totalMinor: number;
  createdAt: Date;
  items: { name: string; quantity: number }[];
};

const date = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function OrderList({ orders }: { orders: OrderRow[] }) {
  return (
    <ul className="card divide-y divide-line overflow-hidden">
      {orders.map((o) => (
        <li key={o.id}>
          <Link href={`/order/${o.reference}`} className="flex items-center justify-between gap-4 px-4 py-3 transition hover:bg-brand-soft/40">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium">
                {o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}
              </div>
              <div className="text-xs text-muted">
                <span className="font-mono">{o.reference}</span>, {date(o.createdAt)}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-sm font-semibold">{formatMoney(o.totalMinor)}</div>
              <div className="flex items-center justify-end gap-1.5 text-xs text-muted">
                <span className={`h-2 w-2 rounded-full ${STATUS_DOT[o.status]}`} aria-hidden />
                {STATUS_LABEL[o.status]}
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
