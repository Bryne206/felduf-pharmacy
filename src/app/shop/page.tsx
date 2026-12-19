import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { stockOf } from "@/lib/stock";
import ProductCard from "@/components/ProductCard";
import FilterToggle from "@/components/FilterToggle";

export const metadata = { title: "Shop" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;

async function retryQuery<T>(fn: () => Promise<T>, retries = 2, delayMs = 500): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (retries <= 0) throw error;
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    return retryQuery(fn, retries - 1, delayMs * 2);
  }
}

type Search = {
  q?: string;
  kind?: string;
  category?: string;
  brand?: string;
  strength?: string;
  pack?: string;
  sort?: string;
  page?: string;
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const kind = sp.kind === "MEDICINE" || sp.kind === "EQUIPMENT" ? sp.kind : undefined;
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const where: Prisma.ProductWhereInput = {
    published: true,
    ...(kind && { kind }),
    ...(sp.category && { category: { slug: sp.category } }),
    ...(sp.brand && { brand: sp.brand }),
    ...(sp.strength && { strength: sp.strength }),
    ...(sp.pack && { packSize: sp.pack }),
    ...(sp.q && {
      OR: [
        { name: { contains: sp.q, mode: "insensitive" } },
        { brand: { contains: sp.q, mode: "insensitive" } },
        { description: { contains: sp.q, mode: "insensitive" } },
      ],
    }),
  };

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sp.sort === "price_asc"
      ? { priceMinor: "asc" }
      : sp.sort === "price_desc"
        ? { priceMinor: "desc" }
        : sp.sort === "name"
          ? { name: "asc" }
          : { createdAt: "desc" };

  const facetWhere: Prisma.ProductWhereInput = { published: true, ...(kind && { kind }) };

  const [products, total, categories, brands] = await retryQuery(() =>
    Promise.all([
      db.product.findMany({
        where,
        orderBy,
        include: { batches: true },
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
      db.product.count({ where }),
      db.category.findMany({ where: kind ? { kind } : {}, orderBy: { name: "asc" } }),
      db.product.findMany({ where: { ...facetWhere, brand: { not: null } }, select: { brand: true }, distinct: ["brand"], orderBy: { brand: "asc" } }),
    ])
  );

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (patch: Partial<Search>) => {
    const next = new URLSearchParams();
    const merged = { ...sp, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) next.set(k, v);
    return `/shop?${next.toString()}`;
  };

  const heading =
    kind === "MEDICINE" ? "Medicines" : kind === "EQUIPMENT" ? "Equipment" : "Shop";

  // Type tabs keep the search and sort, but drop category and brand,
  // since those differ between medicines and equipment.
  const tab = (k?: "MEDICINE" | "EQUIPMENT") => {
    const next = new URLSearchParams();
    if (k) next.set("kind", k);
    if (sp.q) next.set("q", sp.q);
    if (sp.sort) next.set("sort", sp.sort);
    const qs = next.toString();
    return qs ? `/shop?${qs}` : "/shop";
  };
  const tabs = [
    { label: "All", k: undefined, active: !kind },
    { label: "Medicines", k: "MEDICINE" as const, active: kind === "MEDICINE" },
    { label: "Equipment", k: "EQUIPMENT" as const, active: kind === "EQUIPMENT" },
  ];

  const categoryName = categories.find((c) => c.slug === sp.category)?.name;
  const sortLabel: Record<string, string> = {
    price_asc: "Price: low to high",
    price_desc: "Price: high to low",
    name: "Name A–Z",
  };
  const chips = [
    sp.q && { label: `“${sp.q}”`, href: link({ q: undefined, page: undefined }) },
    categoryName && { label: categoryName, href: link({ category: undefined, page: undefined }) },
    sp.brand && { label: sp.brand, href: link({ brand: undefined, page: undefined }) },
    sp.strength && { label: sp.strength, href: link({ strength: undefined, page: undefined }) },
    sp.pack && { label: sp.pack, href: link({ pack: undefined, page: undefined }) },
    sp.sort && sortLabel[sp.sort] && { label: sortLabel[sp.sort], href: link({ sort: undefined, page: undefined }) },
  ].filter(Boolean) as { label: string; href: string }[];
  const filterCount = [sp.category, sp.brand, sp.sort].filter(Boolean).length;

  return (
    <div className="container-page py-10">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-3xl font-semibold sm:text-4xl">{heading}</h1>
          <p className="mt-1 text-sm text-muted">
            {total} {total === 1 ? "product" : "products"}
          </p>
        </div>
        <nav className="flex gap-1 rounded-full border border-line bg-card p-1 text-sm font-medium" aria-label="Product type">
          {tabs.map((t) => (
            <Link
              key={t.label}
              href={tab(t.k)}
              aria-current={t.active ? "page" : undefined}
              className={`rounded-full px-4 py-1.5 transition ${t.active ? "bg-brand text-white" : "text-muted hover:text-brand"}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      </div>

      {/* Search and filters: a plain GET form, so it works without JavaScript */}
      <form action="/shop" className="mt-6 flex gap-2">
        {kind && <input type="hidden" name="kind" value={kind} />}
        <label htmlFor="q" className="sr-only">Search products</label>
        <input id="q" name="q" type="search" defaultValue={sp.q} placeholder="Search products" className="input min-w-0 flex-1" />
        <FilterToggle activeCount={filterCount}>
          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="category">Category</label>
              <select id="category" name="category" defaultValue={sp.category ?? ""} className="input">
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>
            {brands.length > 0 && (
              <div>
                <label className="label" htmlFor="brand">Brand</label>
                <select id="brand" name="brand" defaultValue={sp.brand ?? ""} className="input">
                  <option value="">All brands</option>
                  {brands.map((b) => (
                    <option key={b.brand} value={b.brand!}>{b.brand}</option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="label" htmlFor="sort">Sort by</label>
              <select id="sort" name="sort" defaultValue={sp.sort ?? ""} className="input">
                <option value="">Newest first</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
                <option value="name">Name A–Z</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button className="btn btn-primary flex-1">Show results</button>
              <Link href={tab(kind)} className="btn btn-ghost">Clear</Link>
            </div>
          </div>
        </FilterToggle>
        <button className="btn btn-primary shrink-0 !px-4 max-sm:hidden">Search</button>
      </form>

      {chips.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {chips.map((c) => (
            <Link key={c.label} href={c.href} className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-brand hover:underline" aria-label={`Remove ${c.label}`}>
              {c.label} <span aria-hidden>×</span>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-6">
        <section>
          {products.length === 0 ? (
            <div className="card p-10 text-center text-muted">
              No products match your filters.{" "}
              <Link href="/quote" className="font-semibold text-brand underline">
                Can&apos;t find something? Ask us.
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {products.map((p, i) => (
                <ProductCard key={p.id} product={p} stock={stockOf(p.batches)} priority={i < 4} />
              ))}
            </div>
          )}

          {pages > 1 && (
            <nav className="mt-8 flex items-center justify-center gap-3 text-sm" aria-label="Pagination">
              {page > 1 && <Link className="btn btn-ghost" href={link({ page: String(page - 1) })}>← Previous</Link>}
              <span className="text-muted">Page {page} of {pages}</span>
              {page < pages && <Link className="btn btn-ghost" href={link({ page: String(page + 1) })}>Next →</Link>}
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}