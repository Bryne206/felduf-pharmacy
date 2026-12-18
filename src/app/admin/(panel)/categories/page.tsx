import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import SubmitButton from "@/components/SubmitButton";
import { deleteCategory, saveCategory } from "../../actions";

export default async function AdminCategories({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string; error?: string }>;
}) {
  await requireAdmin();
  const { saved, deleted, error } = await searchParams;
  const categories = await db.category.findMany({
    orderBy: [{ kind: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });

  const errors: Record<string, string> = {
    empty: "Please type a category name.",
    duplicate: "A category with that name already exists.",
    used: "That category still has products. Move or delete them first.",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Categories</h1>
        <p className="text-sm text-muted">Every product belongs to one category, for example “Pain relief” or “Hospital beds”.</p>
      </div>

      {(saved || deleted) && (
        <p className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{saved ? "Category added." : "Category deleted."}</p>
      )}
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{errors[error] ?? "Something went wrong."}</p>}

      <div className="card p-4">
        <h2 className="mb-3 font-semibold">Add a category</h2>
        <form action={saveCategory} className="grid items-center gap-3 sm:grid-cols-[1fr_12rem_auto]">
          <input name="name" required placeholder="Category name" className="input" aria-label="Category name" />
          <select name="kind" className="input" aria-label="Type">
            <option value="MEDICINE">Medicine</option>
            <option value="EQUIPMENT">Equipment</option>
          </select>
          <SubmitButton className="btn btn-primary !py-2">Add</SubmitButton>
        </form>
      </div>

      <div className="space-y-3">
        {categories.map((c) => (
          <div key={c.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-semibold">{c.name}</p>
              <p className="text-xs text-muted">
                {c.kind === "MEDICINE" ? "Medicine" : "Equipment"} · {c._count.products} product{c._count.products === 1 ? "" : "s"}
              </p>
            </div>
            <form action={deleteCategory.bind(null, c.id)}>
              <SubmitButton className="btn btn-danger !py-2" confirm="Delete this category?">Delete</SubmitButton>
            </form>
          </div>
        ))}
        {categories.length === 0 && <p className="text-muted">No categories yet. Add one above.</p>}
      </div>
    </div>
  );
}
