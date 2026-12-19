import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { stockOf } from "@/lib/stock";

export default async function AdminProducts({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  await requireAdmin();
  const { deleted } = await searchParams;
  const products = await db.product.findMany({
    orderBy: { createdAt: "desc" },
    include: { batches: true, category: true },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Products</h1>
        <Link href="/admin/products/new" className="btn btn-primary">Add product</Link>
      </div>
      {deleted && <p className="rounded-xl bg-green-50 p-3 text-sm text-green-800">Product deleted.</p>}
      <div className="card overflow-hidden">
        <table className="table-admin table-stack w-full">
          <thead>
            <tr><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th></tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const stock = stockOf(p.batches);
              return (
                <tr key={p.id}>
                  <td data-label="">
                    <Link href={`/admin/products/${p.id}`} className="group flex items-center gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-white">
                        {p.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.imageUrl} alt="" loading="lazy" className="h-full w-full object-contain p-0.5" />
                        ) : (
                          <span className="text-xs text-muted">—</span>
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-semibold group-hover:text-brand">{p.name}</span>
                        <span className="block text-xs text-muted">{[p.brand, p.strength, p.packSize].filter(Boolean).join(" · ")}</span>
                      </span>
                    </Link>
                  </td>
                  <td data-label="Category">{p.category.name}</td>
                  <td data-label="Price">{p.quoteOnly ? "Quote only" : formatMoney(p.priceMinor)}</td>
                  <td data-label="Stock" className={!p.quoteOnly && stock <= 5 ? "font-semibold text-red-600" : ""}>{p.quoteOnly ? "—" : stock}</td>
                  <td data-label="Status">
                    <span>
                    <span className={`inline-flex items-center gap-1.5 text-sm ${p.published ? "text-ink" : "text-muted"}`}>
                      <span className={`h-2 w-2 rounded-full ${p.published ? "bg-green-500" : "bg-slate-300"}`} aria-hidden />
                      {p.published ? "Live" : "Hidden"}
                    </span>
                    {p.requiresPrescription && <span className="badge ml-1 bg-ink-fixed text-white dark:bg-white/20">Rx</span>}
                    </span>
                  </td>
                </tr>
              );
            })}
            {products.length === 0 && (
              <tr><td data-label="" colSpan={5} className="py-10 text-center text-muted">No products yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
