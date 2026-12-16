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
import Icon from "@/components/Icons";

export const dynamic = "force-dynamic";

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
    <div className="wrap page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="breadcrumb">
        <Link href="/shop">Shop</Link> /{" "}
        <Link href={`/shop?category=${product.category.slug}`}>{product.category.name}</Link>
      </nav>

      <div className="product-layout">
        <div className="product-gallery">
          <ProductImage src={product.imageUrl} alt={product.name} kind={product.kind} />
        </div>

        <div className="product-info">
          {product.brand && <p className="product-brand">{product.brand}</p>}
          <h1>{product.name}</h1>
          <p className="product-meta">
            {[product.strength, product.packSize].filter(Boolean).join(" · ")}
          </p>

          <div className="product-tags">
            {product.requiresPrescription && <span className="tag tag--dark">Prescription required</span>}
            {product.warrantyMonths ? (
              <span className="tag">{product.warrantyMonths}-month warranty</span>
            ) : null}
            {!product.quoteOnly && (
              <span className={`tag ${stock > 0 ? "tag--ok" : "tag--danger"}`}>
                {stock > 0 ? (stock <= 5 ? `Only ${stock} left` : "In stock") : "Out of stock"}
              </span>
            )}
          </div>

          <p className="product-price">
            {product.quoteOnly ? "Price on request" : formatMoney(product.priceMinor)}
            {product.compareAtMinor && !product.quoteOnly ? (
              <s>{formatMoney(product.compareAtMinor)}</s>
            ) : null}
          </p>

          <div className="product-actions">
            {!product.quoteOnly && <AddToCart productId={product.id} stock={stock} />}
            <div className="product-actions__row">
              <Link
                href={`/quote?product=${product.slug}`}
                className={`btn ${product.quoteOnly ? "btn--primary" : "btn--ghost"}`}
              >
                Request a quote / bulk order
              </Link>
              <a href={whatsappLink(waText)} target="_blank" rel="noopener" className="btn btn--whatsapp">
                <Icon name="whatsapp" className="icon icon--light" /> Chat on WhatsApp
              </a>
            </div>
          </div>

          {product.requiresPrescription && (
            <p className="notice">
              This medicine needs a valid prescription. You&apos;ll upload it at
              checkout and our pharmacist will confirm it before dispatch.
            </p>
          )}

          {expiry && (
            <p className="product-expiry">
              Earliest expiry in stock: {expiry.toLocaleDateString("en-GB", { month: "short", year: "numeric" })}
            </p>
          )}

          {product.description && (
            <div className="product-section">
              <h2>About this product</h2>
              <p>{product.description}</p>
            </div>
          )}

          {specs.length > 0 && (
            <div className="product-section">
              <h2>Specifications</h2>
              <dl className="spec-list">
                {specs.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{String(v)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="related">
          <h2>You may also need</h2>
          <div className="product-grid product-grid--4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} stock={stockOf(p.batches)} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
