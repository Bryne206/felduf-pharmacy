import Link from "next/link";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { stockOf } from "@/lib/stock";

export default async function AdminProducts() {
  const products = await db.product.findMany({
    orderBy: { createdAt: "desc" },
    include: { batches: true, category: true },
  });

  return (
    <div className="admin-stack">
      <div className="admin-head">
        <h1>Products</h1>
        <Link href="/admin/products/new" className="btn btn--primary">Add product</Link>
      </div>
      <div className="box box--flush">
        <table className="table table--stack">
          <thead>
            <tr><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th></tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const stock = stockOf(p.batches);
              return (
                <tr key={p.id}>
                  <td data-label="">
                    <Link href={`/admin/products/${p.id}`} className="cell-title">{p.name}</Link>
                    <div className="cell-sub">{[p.brand, p.strength, p.packSize].filter(Boolean).join(" · ")}</div>
                  </td>
                  <td data-label="Category">{p.category.name}</td>
                  <td data-label="Price">{p.quoteOnly ? "Quote only" : formatMoney(p.priceMinor)}</td>
                  <td data-label="Stock" className={!p.quoteOnly && stock <= 5 ? "is-low" : ""}>{p.quoteOnly ? "—" : stock}</td>
                  <td data-label="Status">
                    <span>
                      <span className={`tag ${p.published ? "tag--ok" : "tag--muted"}`}>
                        {p.published ? "Published" : "Hidden"}
                      </span>
                      {p.requiresPrescription && <span className="tag tag--dark" style={{ marginLeft: "0.25rem" }}>Rx</span>}
                    </span>
                  </td>
                </tr>
              );
            })}
            {products.length === 0 && (
              <tr><td data-label="" colSpan={5} className="is-empty">No products yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
