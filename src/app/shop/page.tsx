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

  const [products, total, categories, brands, strengths, packs] = await retryQuery(() =>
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
      db.product.findMany({ where: { ...facetWhere, strength: { not: null } }, select: { strength: true }, distinct: ["strength"], orderBy: { strength: "asc" } }),
      db.product.findMany({ where: { ...facetWhere, packSize: { not: null } }, select: { packSize: true }, distinct: ["packSize"], orderBy: { packSize: "asc" } }),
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
    kind === "MEDICINE" ? "Medicines" : kind === "EQUIPMENT" ? "Hospital equipment" : "All products";

  return (
    <div className="wrap page">
      <div className="page-head" style={{ marginBottom: 0 }}>
        <h1>{heading}</h1>
        <p className="small">{total} products</p>
      </div>

      <div className="shop-layout">
        {/* Filters: a plain GET form, so it works without JavaScript */}
        <aside>
          <FilterToggle activeCount={[sp.q, sp.category, sp.brand, sp.strength, sp.pack, sp.sort].filter(Boolean).length}>
            <form action="/shop" className="box filters">
              <div className="field">
                <label className="label" htmlFor="q">Search</label>
                <input id="q" name="q" defaultValue={sp.q} placeholder="Name or brand" className="input" />
              </div>
              <div className="field">
                <label className="label" htmlFor="kind">Type</label>
                <select id="kind" name="kind" defaultValue={kind ?? ""} className="input">
                  <option value="">All</option>
                  <option value="MEDICINE">Medicines</option>
                  <option value="EQUIPMENT">Equipment</option>
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="category">Category</label>
                <select id="category" name="category" defaultValue={sp.category ?? ""} className="input">
                  <option value="">All</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </div>
              {brands.length > 0 && (
                <div className="field">
                  <label className="label" htmlFor="brand">Brand</label>
                  <select id="brand" name="brand" defaultValue={sp.brand ?? ""} className="input">
                    <option value="">All</option>
                    {brands.map((b) => (
                      <option key={b.brand} value={b.brand!}>{b.brand}</option>
                    ))}
                  </select>
                </div>
              )}
              {strengths.length > 0 && (
                <div className="field">
                  <label className="label" htmlFor="strength">Strength</label>
                  <select id="strength" name="strength" defaultValue={sp.strength ?? ""} className="input">
                    <option value="">All</option>
                    {strengths.map((s) => (
                      <option key={s.strength} value={s.strength!}>{s.strength}</option>
                    ))}
                  </select>
                </div>
              )}
              {packs.length > 0 && (
                <div className="field">
                  <label className="label" htmlFor="pack">Pack size</label>
                  <select id="pack" name="pack" defaultValue={sp.pack ?? ""} className="input">
                    <option value="">All</option>
                    {packs.map((p) => (
                      <option key={p.packSize} value={p.packSize!}>{p.packSize}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="field">
                <label className="label" htmlFor="sort">Sort by</label>
                <select id="sort" name="sort" defaultValue={sp.sort ?? ""} className="input">
                  <option value="">Newest</option>
                  <option value="price_asc">Price: low to high</option>
                  <option value="price_desc">Price: high to low</option>
                  <option value="name">Name</option>
                </select>
              </div>
              <div className="filters__buttons">
                <button className="btn btn--primary">Apply</button>
                <Link href="/shop" className="btn btn--ghost">Reset</Link>
              </div>
            </form>
          </FilterToggle>
        </aside>

        <section>
          {products.length === 0 ? (
            <div className="box empty-state">
              No products match your filters.{" "}
              <Link href="/quote" className="text-link">
                Can&apos;t find something? Ask us.
              </Link>
            </div>
          ) : (
            <div className="product-grid product-grid--3">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} stock={stockOf(p.batches)} />
              ))}
            </div>
          )}

          {pages > 1 && (
            <nav className="pagination" aria-label="Pagination">
              {page > 1 && <Link className="btn btn--ghost" href={link({ page: String(page - 1) })}>Previous</Link>}
              <span>Page {page} of {pages}</span>
              {page < pages && <Link className="btn btn--ghost" href={link({ page: String(page + 1) })}>Next</Link>}
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}
