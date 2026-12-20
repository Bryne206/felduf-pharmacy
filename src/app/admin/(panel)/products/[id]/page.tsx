import { requireAdmin } from "@/lib/auth";
import SubmitButton from "@/components/SubmitButton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { toInputMoney } from "@/lib/money";
import ImageUploader from "@/components/ImageUploader";
import { addBatch, deleteBatch, deleteProduct, saveProduct } from "../../../actions";

export default async function AdminProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string; hidden?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const { saved, error, hidden } = await searchParams;
  const isNew = id === "new";

  const [product, categories] = await Promise.all([
    isNew
      ? null
      : db.product.findUnique({
          where: { id },
          include: { batches: { orderBy: { expiryDate: "asc" } } },
        }),
    db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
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
    <div className="space-y-5">
      <Link href="/admin/products" className="text-sm text-muted hover:text-brand">Back to products</Link>
      <h1 className="text-2xl font-semibold">{isNew ? "Add product" : product!.name}</h1>

      {saved && <p className="rounded-xl bg-green-50 p-3 text-sm text-green-800">Saved.</p>}
      {hidden && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          This product is on past orders, so it can&apos;t be deleted. It has been hidden from the shop instead.
        </p>
      )}
      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {error === "slug"
            ? "Could not save — that URL name (slug) is already used by another product."
            : "Please fill in the name, category and price."}
        </p>
      )}
      {categories.length === 0 && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          Add at least one category first: <Link href="/admin/categories" className="underline">go to Categories</Link>.
        </p>
      )}

      <form action={save} className="card grid gap-5 p-4 sm:p-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <label className="label" htmlFor="name">Name</label>
          <input id="name" name="name" required defaultValue={product?.name} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="kind">Type</label>
          <select id="kind" name="kind" defaultValue={product?.kind ?? "MEDICINE"} className="input">
            <option value="MEDICINE">Medicine</option>
            <option value="EQUIPMENT">Hospital equipment</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="categoryId">Category</label>
          <select id="categoryId" name="categoryId" required defaultValue={product?.categoryId} className="input">
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name} ({c.kind.toLowerCase()})</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="brand">Brand</label>
          <input id="brand" name="brand" defaultValue={product?.brand ?? ""} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="slug">URL name (optional)</label>
          <input id="slug" name="slug" defaultValue={product?.slug ?? ""} className="input" placeholder="auto from name" />
        </div>
        <div>
          <label className="label" htmlFor="price">Price (GHS)</label>
          <input id="price" name="price" inputMode="decimal" defaultValue={toInputMoney(product?.priceMinor)} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="compareAt">Old price (optional)</label>
          <input id="compareAt" name="compareAt" inputMode="decimal" defaultValue={toInputMoney(product?.compareAtMinor)} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="strength">Strength (medicines)</label>
          <input id="strength" name="strength" defaultValue={product?.strength ?? ""} className="input" placeholder="500mg" />
        </div>
        <div>
          <label className="label" htmlFor="packSize">Pack size</label>
          <input id="packSize" name="packSize" defaultValue={product?.packSize ?? ""} className="input" placeholder="Box of 20 tablets" />
        </div>
        <div>
          <label className="label" htmlFor="warrantyMonths">Warranty in months (equipment)</label>
          <input id="warrantyMonths" name="warrantyMonths" type="number" min={0} defaultValue={product?.warrantyMonths ?? ""} className="input" />
        </div>
        <div className="md:col-span-2">
          <span className="label">Product photo</span>
          <ImageUploader name="imageUrl" defaultValue={product?.imageUrl ?? ""} />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="description">Description</label>
          <textarea id="description" name="description" rows={4} defaultValue={product?.description} className="input" />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="specs">Specifications (one per line, “Name: value”)</label>
          <textarea id="specs" name="specs" rows={4} defaultValue={specsText} className="input font-mono" placeholder={"Power: 220V\nWeight: 45 kg"} />
        </div>
        <div className="flex flex-wrap gap-4 md:col-span-2">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="published" defaultChecked={product?.published ?? true} className="accent-brand" /> Published</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="requiresPrescription" defaultChecked={product?.requiresPrescription} className="accent-brand" /> Prescription required</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="quoteOnly" defaultChecked={product?.quoteOnly} className="accent-brand" /> Quote only (no cart)</label>
        </div>
        <div className="md:col-span-2">
          <SubmitButton className="btn btn-primary">{isNew ? "Create product" : "Save changes"}</SubmitButton>
        </div>
      </form>

      {product && (
        <section className="card space-y-5 p-4 sm:p-5">
          <div>
            <h2 className="text-base font-semibold">Stock: batches &amp; serials</h2>
            <p className="text-sm text-muted">
              Stock is the total of all non-expired batches. Orders use the batch that expires first.
              For equipment, add one batch per delivery and put the serial number(s) in the serial field.
            </p>
          </div>
          <table className="table-admin table-stack w-full">
            <thead><tr><th>Batch</th><th>Serial</th><th>Expiry</th><th>Qty</th><th /></tr></thead>
            <tbody>
              {product.batches.map((b) => {
                const expired = b.expiryDate && b.expiryDate < new Date();
                return (
                  <tr key={b.id}>
                    <td data-label="Batch">{b.batchNo}</td>
                    <td data-label="Serial">{b.serialNo ?? "—"}</td>
                    <td data-label="Expiry" className={expired ? "font-semibold text-red-600" : ""}>
                      {b.expiryDate ? b.expiryDate.toLocaleDateString("en-GB") : "—"}{expired ? " (expired)" : ""}
                    </td>
                    <td data-label="Quantity">{b.quantity}</td>
                    <td data-label="" className="text-right">
                      <form action={deleteBatch.bind(null, product.id, b.id)}>
                        <SubmitButton className="inline-flex items-center gap-1.5 text-sm text-red-600 hover:underline" confirm="Delete this batch?">Delete</SubmitButton>
                      </form>
                    </td>
                  </tr>
                );
              })}
              {product.batches.length === 0 && (
                <tr><td data-label="" colSpan={5} className="py-6 text-center text-muted">No stock yet — add a batch below.</td></tr>
              )}
            </tbody>
          </table>

          <form action={addBatch.bind(null, product.id)} className="grid gap-3 sm:grid-cols-5">
            <input name="batchNo" required placeholder="Batch no." className="input" />
            <input name="serialNo" placeholder="Serial no." className="input" />
            <input name="expiryDate" type="date" className="input" aria-label="Expiry date" />
            <input name="quantity" type="number" min={0} required placeholder="Qty" className="input" />
            <SubmitButton className="btn btn-primary">Add batch</SubmitButton>
          </form>
        </section>
      )}

      {product && (
        <form action={deleteProduct.bind(null, product.id)} className="card flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-sm text-muted">
            Delete this product and its stock. If customers have ordered it before, it is hidden instead.
          </p>
          <SubmitButton className="btn btn-danger" confirm="Delete this product?">Delete product</SubmitButton>
        </form>
      )}
    </div>
  );
}
