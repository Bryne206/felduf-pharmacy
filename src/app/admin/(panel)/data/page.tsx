import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import SubmitButton from "@/components/SubmitButton";
import { wipeData } from "../../actions";

export const metadata = { title: "Data" };

export default async function DataPage({
  searchParams,
}: {
  searchParams: Promise<{ wiped?: string; o?: string; q?: string; error?: string }>;
}) {
  await requireOwner();
  const sp = await searchParams;
  const [orders, unpaid, quotes] = await Promise.all([
    db.order.count(),
    db.order.count({ where: { OR: [{ paymentStatus: "UNPAID" }, { status: "CANCELLED" }] } }),
    db.quoteRequest.count(),
  ]);

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Data</h1>
        <p className="mt-1 text-sm text-muted">Download your records, or clear them out (for example test orders before launch).</p>
      </div>

      <section className="card space-y-4 p-4 sm:p-5">
        <h2 className="text-base font-semibold">Export</h2>
        <p className="text-sm text-muted">Files open in Excel or Google Sheets. Leave the dates empty to get everything.</p>
        {[
          { kind: "orders", label: "Orders", note: `${orders} orders: one row per order with customer, payment and totals` },
          { kind: "order-items", label: "Order items", note: "One row per product sold, good for sales reports" },
          { kind: "quotes", label: "Quote requests", note: `${quotes} quote requests` },
        ].map((e) => (
          <form key={e.kind} action={`/admin/export/${e.kind}`} method="get" className="flex flex-wrap items-end gap-3 border-t border-line pt-4">
            <div className="min-w-48 flex-1">
              <div className="font-semibold">{e.label}</div>
              <div className="text-xs text-muted">{e.note}</div>
            </div>
            <label className="text-xs text-muted">
              From
              <input type="date" name="from" className="input mt-1 !py-1.5" />
            </label>
            <label className="text-xs text-muted">
              To
              <input type="date" name="to" className="input mt-1 !py-1.5" />
            </label>
            <button className="btn btn-ghost">Download CSV</button>
          </form>
        ))}
      </section>

      <section className="card space-y-4 border-red-200 p-4 sm:p-5">
        <h2 className="text-base font-semibold text-red-700">Wipe records</h2>
        <p className="text-sm text-muted">
          This permanently deletes records. Download an export first if you might need them. Stock held by deleted
          orders goes back on the shelf. Products, categories, delivery areas, news and staff are not touched.
        </p>
        {sp.wiped && (
          <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">
            Deleted {sp.o ?? 0} orders and {sp.q ?? 0} quote requests.
          </p>
        )}
        {sp.error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {sp.error === "confirm" ? "Type DELETE in capitals to confirm." : "Choose what to delete."}
          </p>
        )}
        <form action={wipeData} className="space-y-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="orders" value="all" className="accent-brand" /> All orders ({orders})
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="orders" value="unpaid" className="accent-brand" /> Only unpaid or cancelled orders ({unpaid})
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" name="orders" value="none" defaultChecked className="accent-brand" /> No orders
          </label>
          <label className="flex items-center gap-2 border-t border-line pt-3 text-sm">
            <input type="checkbox" name="quotes" className="h-4 w-4 accent-brand" /> All quote requests ({quotes})
          </label>
          <div>
            <label className="label" htmlFor="confirm">Type DELETE to confirm</label>
            <input id="confirm" name="confirm" autoComplete="off" className="input max-w-xs" />
          </div>
          <SubmitButton className="btn btn-danger" confirm="Permanently delete the selected records?">Delete permanently</SubmitButton>
        </form>
      </section>
    </div>
  );
}
