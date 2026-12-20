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
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">
          Products <span className="text-base font-normal text-muted">{products.length}</span>
        </h1>
        <Link href="/admin/products/new" className="btn btn-primary !py-2">Add product</Link>
      </div>
      {deleted && <p className="rounded-xl bg-green-50 p-3 text-sm text-green-800">Product deleted.</p>}
      {products.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted">No products yet.</div>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          <li className="hidden bg-paper/60 px-4 py-2 text-xs font-medium text-muted sm:grid sm:grid-cols-[minmax(0,1fr)_11rem_7rem_4rem_6rem] sm:gap-x-4">
            <span>Name</span><span>Category</span><span>Price</span><span>Stock</span><span>Status</span>
          </li>
          {products.map((p) => {
            const stock = stockOf(p.batches);
            const lowStock = !p.quoteOnly && stock <= 5;
            return (
              <li key={p.id}>
                <Link
                  href={`/admin/products/${p.id}`}
                  className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-2 transition hover:bg-brand-soft/40 sm:grid-cols-[minmax(0,1fr)_11rem_7rem_4rem_6rem]"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-white">
                      {p.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.imageUrl} alt="" loading="lazy" className="h-full w-full object-contain p-0.5" />
                      ) : (
                        <span className="text-xs text-muted">—</span>
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-semibold group-hover:text-brand">{p.name}</span>
                        {p.requiresPrescription && <span className="badge shrink-0 bg-ink-fixed !px-1.5 !py-0 text-[10px] text-white dark:bg-white/20">Rx</span>}
                      </span>
                      <span className="block truncate text-xs text-muted">
                        <span className="sm:hidden">
                          {!p.published && <span className="text-amber-700">Hidden · </span>}
                          {p.category.name}
                        </span>
                        <span className="hidden sm:inline">{[p.brand, p.strength, p.packSize].filter(Boolean).join(" · ")}</span>
                      </span>
                    </span>
                  </span>
                  <span className="hidden truncate text-sm text-muted sm:block">{p.category.name}</span>
                  <span className="text-right text-sm font-medium sm:text-left">
                    {p.quoteOnly ? "Quote only" : formatMoney(p.priceMinor)}
                    {/* Stock under the price on phones */}
                    {!p.quoteOnly && (
                      <span className={`block text-xs font-normal sm:hidden ${lowStock ? "font-semibold text-red-600" : "text-muted"}`}>{stock} in stock</span>
                    )}
                  </span>
                  <span className={`hidden text-sm sm:block ${lowStock ? "font-semibold text-red-600" : ""}`}>{p.quoteOnly ? "—" : stock}</span>
                  <span className={`hidden items-center gap-1.5 text-sm sm:inline-flex ${p.published ? "text-ink" : "text-muted"}`}>
                    <span className={`h-2 w-2 rounded-full ${p.published ? "bg-green-500" : "bg-slate-300"}`} aria-hidden />
                    {p.published ? "Live" : "Hidden"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
