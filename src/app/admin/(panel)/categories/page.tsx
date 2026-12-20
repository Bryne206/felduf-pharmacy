import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import SubmitButton from "@/components/SubmitButton";
import ImageUploader from "@/components/ImageUploader";
import CategoryIcon from "@/components/shop/CategoryIcon";
import { deleteCategory, moveCategory, saveCategory } from "../../actions";

type Cat = { id: string; name: string; kind: "MEDICINE" | "EQUIPMENT"; imageUrl: string | null };

// Name, type and picture. Used for adding and for changing a category.
function CategoryForm({ cat, cancel }: { cat?: Cat; cancel?: boolean }) {
  return (
    <form action={saveCategory.bind(null, cat?.id ?? null)} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_15rem]">
        <div>
          <label className="label" htmlFor={`name-${cat?.id ?? "new"}`}>Name</label>
          <input id={`name-${cat?.id ?? "new"}`} name="name" required defaultValue={cat?.name} placeholder="For example: First Aid" className="input" />
        </div>
        <div>
          <label className="label" htmlFor={`kind-${cat?.id ?? "new"}`}>Type</label>
          <select id={`kind-${cat?.id ?? "new"}`} name="kind" defaultValue={cat?.kind ?? "MEDICINE"} className="input">
            <option value="MEDICINE">Medicine and wellness</option>
            <option value="EQUIPMENT">Equipment</option>
          </select>
        </div>
      </div>
      <div>
        <p className="label">Picture</p>
        <ImageUploader name="imageUrl" defaultValue={cat?.imageUrl ?? ""} maxSide={800} round />
        <p className="mt-2 text-xs text-muted">Shown in a circle, so a square photo with the item in the middle looks best.</p>
      </div>
      <div className="flex gap-2">
        <SubmitButton className="btn btn-primary !py-2">{cat ? "Save changes" : "Add category"}</SubmitButton>
        {cancel && <Link href="/admin/categories" className="btn btn-ghost !py-2">Cancel</Link>}
      </div>
    </form>
  );
}

export default async function AdminCategories({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string; error?: string; edit?: string }>;
}) {
  await requireAdmin();
  const { saved, deleted, error, edit } = await searchParams;
  const categories = await db.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });

  const errors: Record<string, string> = {
    empty: "Please type a category name.",
    duplicate: "A category with that name already exists.",
    used: "That category still has products. Move them to another category first.",
  };
  const notice = saved === "new" ? "Category added." : saved ? "Category saved." : deleted ? "Category deleted." : "";

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Categories</h1>
        <p className="text-sm text-muted">Shown in this order on the home page, in the shop and in the menu.</p>
      </div>

      {notice && <p className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{errors[error] ?? "Something went wrong."}</p>}

      <ul className="card divide-y divide-line">
        {categories.map((c, i) => (
          <li key={c.id} className="px-3 py-2 sm:px-4">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-white ring-1 ring-line">
                {c.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.imageUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <CategoryIcon slug={c.slug} kind={c.kind} className="h-5 w-5 text-brand/70" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{c.name}</p>
                <p className="truncate text-xs text-muted">
                  {c._count.products} product{c._count.products === 1 ? "" : "s"}
                  <span className="hidden sm:inline">, {c.kind === "MEDICINE" ? "medicine and wellness" : "equipment"}</span>
                  {!c.imageUrl && <span className="text-amber-700"> · no picture</span>}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <form action={moveCategory.bind(null, c.id, -1)}>
                  <button className="btn btn-ghost !px-2 !py-1.5" disabled={i === 0} aria-label={`Move ${c.name} up`} title="Move up">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-4 w-4" aria-hidden><path d="m6 15 6-6 6 6" /></svg>
                  </button>
                </form>
                <form action={moveCategory.bind(null, c.id, 1)}>
                  <button className="btn btn-ghost !px-2 !py-1.5" disabled={i === categories.length - 1} aria-label={`Move ${c.name} down`} title="Move down">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-4 w-4" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
                  </button>
                </form>
                <Link href={edit === c.id ? "/admin/categories" : `/admin/categories?edit=${c.id}`} className="btn btn-ghost !px-3 !py-1.5 text-sm">
                  {edit === c.id ? "Close" : "Edit"}
                </Link>
                <form action={deleteCategory.bind(null, c.id)} className="hidden sm:block">
                  <SubmitButton className="btn btn-danger !px-3 !py-1.5 text-sm" confirm={`Delete ${c.name}?`}>Delete</SubmitButton>
                </form>
              </div>
            </div>
            {edit === c.id && (
              <div className="mt-3 border-t border-line pt-3">
                <CategoryForm cat={c} cancel />
                {/* On phones Delete lives here, so the row has room for the name */}
                <form action={deleteCategory.bind(null, c.id)} className="mt-3 sm:hidden">
                  <SubmitButton className="btn btn-danger !py-2" confirm={`Delete ${c.name}?`}>Delete category</SubmitButton>
                </form>
              </div>
            )}
          </li>
        ))}
        {categories.length === 0 && <li className="p-8 text-center text-sm text-muted">No categories yet. Add one below.</li>}
      </ul>

      <details className="card group" open={!!error && !edit}>
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
          Add a category
          <span className="text-muted transition group-open:rotate-180" aria-hidden>⌄</span>
        </summary>
        <div className="border-t border-line p-4">
          <CategoryForm />
        </div>
      </details>
    </div>
  );
}
