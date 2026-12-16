import Link from "next/link";
import { db } from "@/lib/db";
import { config } from "@/lib/config";
import { stockOf } from "@/lib/stock";
import { livePostWhere } from "@/lib/posts";
import PostCard from "@/components/PostCard";
import ProductCard from "@/components/ProductCard";

export const dynamic = "force-dynamic";

async function retryQuery<T>(fn: () => Promise<T>, retries = 2, delayMs = 500): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (retries <= 0) throw error;
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    return retryQuery(fn, retries - 1, delayMs * 2);
  }
}

export default async function HomePage() {
  const [categories, featured, posts] = await retryQuery(() =>
    Promise.all([
      db.category.findMany({ orderBy: { name: "asc" } }),
      db.product.findMany({
        where: { published: true },
        include: { batches: true },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
      db.post.findMany({
        where: livePostWhere(),
        orderBy: { publishedAt: "desc" },
        take: 3,
      }),
    ])
  );

  return (
    <>
      {/* Hero: swap the photo by replacing public/images/hero-pharmacy.webp */}
      <section className="hero">
        <div className="wrap hero__grid">
          <div>
            <p className="hero__eyebrow">Felduf · Licensed pharmacy · Pay online · We deliver</p>
            <h1>Medicines and medical equipment, delivered to your door.</h1>
            <p className="hero__lead">
              Order everyday medicines or equip your clinic. Pay securely with mobile money or
              card, and we bring it to you.
            </p>
            <div className="hero__actions">
              <Link href="/shop" className="btn btn--primary btn--large">Shop now</Link>
              <Link href="/quote" className="btn btn--ghost btn--large">Request a quote</Link>
            </div>
            <p className="hero__contact">Questions? Call us on {config.phone}.</p>
          </div>
          <div className="hero__photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/hero-pharmacy.webp" alt="" />
          </div>
        </div>
      </section>

      {/* Three facts */}
      <section className="wrap">
        <div className="facts section">
          <div className="fact">
            <h3>Genuine products</h3>
            <p>Sourced from licensed suppliers, with batch and expiry tracking.</p>
          </div>
          <div className="fact">
            <h3>Delivered to you</h3>
            <p>Simple delivery fees by area, free above a set order value.</p>
          </div>
          <div className="fact">
            <h3>Real people to talk to</h3>
            <p>Call or WhatsApp us for advice, bulk orders and hospital quotes.</p>
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="section section--tint">
          <div className="wrap">
            <div className="section-head">
              <h2>Shop by category</h2>
            </div>
            <div className="category-grid">
              {categories.map((c) => (
                <Link key={c.id} href={`/shop?category=${c.slug}`} className="category-link">
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured */}
      <section className="section wrap">
        <div className="section-head">
          <h2>New arrivals</h2>
          <Link href="/shop" className="text-link">View all</Link>
        </div>
        <div className="product-grid product-grid--4">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} stock={stockOf(p.batches)} />
          ))}
        </div>
        {featured.length === 0 && (
          <p className="muted">No products yet. Add some in the admin area.</p>
        )}
      </section>

      {/* News & offers */}
      {posts.length > 0 && (
        <section className="section section--tint">
          <div className="wrap">
            <div className="section-head">
              <h2>News &amp; offers</h2>
              <Link href="/news" className="text-link">See all</Link>
            </div>
            <div className="post-grid">
              {posts.map((p) => (
                <PostCard key={p.id} post={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Hospital CTA */}
      <section className="section wrap">
        <div className="band">
          <h2>Equipping a clinic or hospital?</h2>
          <p>
            Tell us what you need: beds, patient monitors, oxygen concentrators and more.
            We reply with a quote, usually the same day.
          </p>
          <Link href="/quote" className="btn btn--light btn--large">Request a quote</Link>
        </div>
      </section>

      {/* How it works */}
      <section className="wrap" style={{ paddingBottom: "1rem" }}>
        <div className="section-head">
          <h2>How it works</h2>
        </div>
        <ol className="steps">
          {["Choose your items", "Pay online or on delivery", "We deliver to your door"].map((t, i) => (
            <li key={t} className="step">
              <p className="step__num">{i + 1}</p>
              <h3>{t}</h3>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
