import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { toInputMoney } from "@/lib/money";
import { addBatch, deleteBatch, saveProduct } from "../../../actions";

export default async function AdminProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { id } = await params;
  const { saved, error } = await searchParams;
  const isNew = id === "new";

  const [product, categories] = await Promise.all([
    isNew
      ? null
      : db.product.findUnique({
          where: { id },
          include: { batches: { orderBy: { expiryDate: "asc" } } },
        }),
    db.category.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (!isNew && !product) notFound();

  const specsText =
    product?.specs && typeof product.specs === "object" && !Array.isArray(product.specs)
      ? Object.entries(product.specs as Record<string, string>)
          .map(([k, v]) => `${k}: ${v}`)
          .join("\n")
      : "";

  const save = saveProduct.bind(null, isNew ? null : id);

  return (
    <div className="admin-stack-lg">
      <Link href="/admin/products" className="back-link">All products</Link>
      <h1>{isNew ? "Add product" : product!.name}</h1>

      {saved && <p className="notice notice--ok">Saved.</p>}
      {error && (
        <p className="notice notice--danger">
          {error === "slug"
            ? "Could not save — that URL name (slug) is already used by another product."
            : "Please fill in the name, category and price."}
        </p>
      )}
      {categories.length === 0 && (
        <p className="notice notice--warn">
          Create at least one category first (run the seed script or add one in Prisma Studio).
        </p>
      )}

      <form action={save} className="box form-grid form-grid--2">
        <div className="field span-2">
          <label className="label" htmlFor="name">Name</label>
          <input id="name" name="name" required defaultValue={product?.name} className="input" />
        </div>
        <div className="field">
          <label className="label" htmlFor="kind">Type</label>
          <select id="kind" name="kind" defaultValue={product?.kind ?? "MEDICINE"} className="input">
            <option value="MEDICINE">Medicine</option>
            <option value="EQUIPMENT">Hospital equipment</option>
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor="categoryId">Category</label>
          <select id="categoryId" name="categoryId" required defaultValue={product?.categoryId} className="input">
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name} ({c.kind.toLowerCase()})</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor="brand">Brand</label>
          <input id="brand" name="brand" defaultValue={product?.brand ?? ""} className="input" />
        </div>
        <div className="field">
          <label className="label" htmlFor="slug">URL name (optional)</label>
          <input id="slug" name="slug" defaultValue={product?.slug ?? ""} className="input" placeholder="auto from name" />
        </div>
        <div className="field">
          <label className="label" htmlFor="price">Price (GHS)</label>
          <input id="price" name="price" inputMode="decimal" defaultValue={toInputMoney(product?.priceMinor)} className="input" />
        </div>
        <div className="field">
          <label className="label" htmlFor="compareAt">Old price (optional)</label>
          <input id="compareAt" name="compareAt" inputMode="decimal" defaultValue={toInputMoney(product?.compareAtMinor)} className="input" />
        </div>
        <div className="field">
          <label className="label" htmlFor="strength">Strength (medicines)</label>
          <input id="strength" name="strength" defaultValue={product?.strength ?? ""} className="input" placeholder="500mg" />
        </div>
        <div className="field">
          <label className="label" htmlFor="packSize">Pack size</label>
          <input id="packSize" name="packSize" defaultValue={product?.packSize ?? ""} className="input" placeholder="Box of 20 tablets" />
        </div>
        <div className="field">
          <label className="label" htmlFor="warrantyMonths">Warranty in months (equipment)</label>
          <input id="warrantyMonths" name="warrantyMonths" type="number" min={0} defaultValue={product?.warrantyMonths ?? ""} className="input" />
        </div>
        <div className="field">
          <label className="label" htmlFor="imageUrl">Image URL</label>
          <input id="imageUrl" name="imageUrl" defaultValue={product?.imageUrl ?? ""} className="input" placeholder="/images/photo.webp or https://…" />
        </div>
        <div className="field span-2">
          <label className="label" htmlFor="description">Description</label>
          <textarea id="description" name="description" rows={4} defaultValue={product?.description} className="input" />
        </div>
        <div className="field span-2">
          <label className="label" htmlFor="specs">Specifications (one per line, “Name: value”)</label>
          <textarea id="specs" name="specs" rows={4} defaultValue={specsText} className="input input--mono" placeholder={"Power: 220V\nWeight: 45 kg"} />
        </div>
        <div className="checks span-2">
          <label className="check"><input type="checkbox" name="published" defaultChecked={product?.published ?? true} /> Published</label>
          <label className="check"><input type="checkbox" name="requiresPrescription" defaultChecked={product?.requiresPrescription} /> Prescription required</label>
          <label className="check"><input type="checkbox" name="quoteOnly" defaultChecked={product?.quoteOnly} /> Quote only (no cart)</label>
        </div>
        <div className="span-2">
          <button className="btn btn--primary">{isNew ? "Create product" : "Save changes"}</button>
        </div>
      </form>

      {product && (
        <section className="box">
          <h2>Stock: batches &amp; serials</h2>
          <p className="muted small" style={{ margin: "0.25rem 0 1rem" }}>
            Stock is the total of all non-expired batches. Orders use the batch that expires first.
            For equipment, add one batch per delivery and put the serial number(s) in the serial field.
          </p>
          <div className="box box--flush">
            <table className="table table--stack">
              <thead><tr><th>Batch</th><th>Serial</th><th>Expiry</th><th>Qty</th><th /></tr></thead>
              <tbody>
                {product.batches.map((b) => {
                  const expired = b.expiryDate && b.expiryDate < new Date();
                  return (
                    <tr key={b.id}>
                      <td data-label="Batch">{b.batchNo}</td>
                      <td data-label="Serial">{b.serialNo ?? "—"}</td>
                      <td data-label="Expiry" className={expired ? "is-low" : ""}>
                        {b.expiryDate ? b.expiryDate.toLocaleDateString("en-GB") : "—"}{expired ? " (expired)" : ""}
                      </td>
                      <td data-label="Quantity">{b.quantity}</td>
                      <td data-label="">
                        <form action={deleteBatch.bind(null, product.id, b.id)}>
                          <button className="link-button">Delete</button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
                {product.batches.length === 0 && (
                  <tr><td data-label="" colSpan={5} className="is-empty">No stock yet — add a batch below.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <form action={addBatch.bind(null, product.id)} className="batch-form">
            <input name="batchNo" required placeholder="Batch no." className="input" />
            <input name="serialNo" placeholder="Serial no." className="input" />
            <input name="expiryDate" type="date" className="input" aria-label="Expiry date" />
            <input name="quantity" type="number" min={0} required placeholder="Qty" className="input" />
            <button className="btn btn--primary">Add batch</button>
          </form>
        </section>
      )}
    </div>
  );
}
