import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { config, whatsappLink } from "@/lib/config";
import { formatMoney } from "@/lib/money";
import { earliestExpiry, stockOf } from "@/lib/stock";
import ProductImage from "@/components/ProductImage";
import ProductCard from "@/components/ProductCard";
import AddToCart from "@/components/AddToCart";
import { WhatsAppIcon } from "@/components/Icons";
import BackBar from "@/components/BackBar";

// Cached and refreshed every minute; admin changes refresh it straight away.
export const revalidate = 60;
// Pages are built the first time someone opens them, then cached.
export async function generateStaticParams() {
  return [];
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const p = await db.product.findUnique({ where: { slug } });
  if (!p || !p.published) return {};
  return {
    title: p.name,
    description: p.description.slice(0, 155) || `Buy ${p.name} from ${config.name}.`,
  };
}

export default async function ProductPage({ params }: Params) {
  const { slug } = await params;
  const product = await db.product.findUnique({
    where: { slug },
    include: { batches: true, category: true },
  });
  if (!product || !product.published) notFound();

  const stock = stockOf(product.batches);
  const expiry = product.kind === "MEDICINE" ? earliestExpiry(product.batches) : null;
  const specs =
    product.specs && typeof product.specs === "object" && !Array.isArray(product.specs)
      ? Object.entries(product.specs as Record<string, string>)
      : [];

  const related = await db.product.findMany({
    where: { published: true, categoryId: product.categoryId, id: { not: product.id } },
    include: { batches: true },
    take: 4,
  });

  const waText = `Hello, I'm interested in "${product.name}"${product.quoteOnly ? " and would like a quote." : "."}`;

  // Structured data helps Google show price and availability.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
    image: product.imageUrl ?? undefined,
    offers: product.quoteOnly
      ? undefined
      : {
          "@type": "Offer",
          priceCurrency: "GHS",
          price: (product.priceMinor / 100).toFixed(2),
          availability: stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        },
  };

  return (
    <div className="container-page py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <BackBar
        fallback="/shop"
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          { label: product.category.name, href: `/shop?category=${product.category.slug}` },
          { label: product.name },
        ]}
      />

      <div className="mt-5 grid gap-6 md:mt-6 md:grid-cols-2 md:gap-10">
        {/* Same look as the shop cards: the whole photo on white, never cropped */}
        <div className="card mx-auto aspect-square w-full max-w-md overflow-hidden bg-white p-6 sm:p-10 md:max-w-none">
          <ProductImage src={product.imageUrl} alt={product.name} kind={product.kind} priority className="rounded-lg" />
        </div>

        <div>
          {product.brand && (
            <p className="text-sm font-medium uppercase tracking-wide text-muted">{product.brand}</p>
          )}
          <h1 className="mt-1 text-2xl font-semibold sm:text-4xl">{product.name}</h1>
          <p className="mt-2 text-sm text-muted">
            {[product.strength, product.packSize].filter(Boolean).join(" · ")}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {product.requiresPrescription && (
              <span className="badge bg-ink-fixed text-white dark:bg-white/20">Prescription required</span>
            )}
            {product.warrantyMonths ? (
              <span className="badge bg-brand-soft text-brand">
                {product.warrantyMonths}-month warranty
              </span>
            ) : null}
            {!product.quoteOnly && (
              <span className={`badge ${stock > 0 ? "bg-brand-soft text-brand" : "bg-red-50 text-red-700"}`}>
                {stock > 0 ? (stock <= 5 ? `Only ${stock} left` : "In stock") : "Out of stock"}
              </span>
            )}
          </div>

          <p className="mt-6 text-3xl font-bold text-brand">
            {product.quoteOnly ? "Price on request" : formatMoney(product.priceMinor)}
            {product.compareAtMinor && !product.quoteOnly ? (
              <span className="ml-3 text-base font-normal text-muted line-through">
                {formatMoney(product.compareAtMinor)}
              </span>
            ) : null}
          </p>

          <div className="mt-6 space-y-3">
            {!product.quoteOnly && <AddToCart productId={product.id} stock={stock} />}
            <div className="flex flex-wrap gap-3">
              <Link
                href={`/quote?product=${product.slug}`}
                className={`btn ${product.quoteOnly ? "btn-primary" : "btn-ghost"}`}
              >
                Request a quote / bulk order
              </Link>
              <a href={whatsappLink(waText)} target="_blank" rel="noopener" className="btn btn-whatsapp">
                <WhatsAppIcon className="h-4 w-4" /> Chat on WhatsApp
              </a>
            </div>
          </div>

          {product.requiresPrescription && (
            <p className="mt-5 rounded-xl bg-brand-soft p-4 text-sm text-brand-dark">
              This medicine needs a valid prescription. You&apos;ll upload it at
              checkout and our pharmacist will confirm it before dispatch.
            </p>
          )}

          {expiry && (
            <p className="mt-4 text-sm text-muted">
              Earliest expiry in stock: {expiry.toLocaleDateString("en-GB", { month: "short", year: "numeric" })}
            </p>
          )}

          {product.description && (
            <div className="mt-8">
              <h2 className="text-xl font-semibold">About this product</h2>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-muted">{product.description}</p>
            </div>
          )}

          {specs.length > 0 && (
            <div className="mt-8">
              <h2 className="text-xl font-semibold">Specifications</h2>
              <dl className="card mt-3 divide-y divide-line text-sm">
                {specs.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-3 gap-4 px-4 py-3">
                    <dt className="font-medium">{k}</dt>
                    <dd className="col-span-2 text-muted">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-semibold">You may also need</h2>
          <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} stock={stockOf(p.batches)} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
