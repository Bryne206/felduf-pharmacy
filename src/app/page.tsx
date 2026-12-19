import Link from "next/link";
import { db } from "@/lib/db";
import { stockOf } from "@/lib/stock";
import { livePostWhere } from "@/lib/posts";
import PostCard from "@/components/PostCard";
import AboutSection from "@/components/AboutSection";
import StorefrontSign from "@/components/StorefrontSign";
import ProductCard from "@/components/ProductCard";
import { config, whatsappLink } from "@/lib/config";
import { formatMoney } from "@/lib/money";

// Cached and refreshed every minute; admin changes refresh it straight away.
export const revalidate = 60;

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
  const [categories, featured, posts, zones] = await retryQuery(() =>
    Promise.all([
      db.category.findMany({ orderBy: { name: "asc" } }),
      db.product.findMany({
        where: { published: true },
        include: { batches: true },
        orderBy: { createdAt: "desc" },
        take: 4,
      }),
      db.post.findMany({
        where: livePostWhere(),
        orderBy: { publishedAt: "desc" },
        take: 3,
      }),
      db.deliveryZone.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    ])
  );

  // Real numbers from the delivery zones, so the promise on the page matches checkout.
  const lowestFee = zones.length ? Math.min(...zones.map((z) => z.feeMinor)) : null;
  const freeFrom = zones
    .map((z) => z.freeOverMinor)
    .filter((n): n is number => typeof n === "number" && n > 0);
  const lowestFree = freeFrom.length ? Math.min(...freeFrom) : null;

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-slate-600 text-white min-h-[24rem] md:min-h-[30rem]">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/hero-pharmacy.webp')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/75 to-slate-900/40" />

        <div className="relative z-10 px-6 py-14 md:px-12 md:py-20 max-w-2xl">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Your pharmacy in {config.address.split(",")[0]}, now online.
          </h1>
          <p className="mt-5 text-base text-slate-200 sm:text-lg">
            Order medicines, supplements and clinic equipment here, pay with mobile money or card,
            and we&apos;ll bring them to you.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/shop" className="btn btn-primary !px-6 !py-3">Go to the shop</Link>
            <a
              href={whatsappLink("Hello, I have a question about a medicine.")}
              target="_blank"
              rel="noopener"
              className="btn !px-6 !py-3 border border-white/60 text-white hover:bg-white/10"
            >
              Ask us on WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* Plain facts, one line each, instead of icon cards */}
      <section className="container-page">
        <ul className="flex flex-col gap-2 border-b border-line py-5 text-sm text-muted sm:flex-row sm:flex-wrap sm:gap-x-8">
          {lowestFee !== null && (
            <li>
              <span className="font-semibold text-ink">Delivery from {formatMoney(lowestFee)}</span>
              {lowestFree !== null && <>, free on orders over {formatMoney(lowestFree)}</>}
            </li>
          )}
          <li>
            <span className="font-semibold text-ink">Pay</span> with MoMo, card or cash on delivery
          </li>
          <li>
            <span className="font-semibold text-ink">Questions?</span>{" "}
            <a href={`tel:${config.phone.replace(/\s/g, "")}`} className="hover:text-brand">{config.phone}</a>
          </li>
        </ul>
      </section>

      {/* A few products, then the shop */}
      <section className="container-page pt-10 sm:pt-14">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-semibold sm:text-3xl">Just in</h2>
          <Link href="/shop" className="text-sm font-semibold text-brand hover:underline">
            See all products →
          </Link>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:gap-4 md:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} stock={stockOf(p.batches)} />
          ))}
        </div>
        {featured.length === 0 && (
          <p className="mt-6 text-muted">No products yet. Add some in the admin area.</p>
        )}

        {categories.length > 0 && (
          <div className="mt-8">
            <p className="text-sm font-semibold">Or browse by category</p>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/shop?category=${c.slug}`}
                  className="btn btn-ghost shrink-0 !py-1.5 text-sm"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Hospital and bulk orders */}
      <section className="container-page pt-12 sm:pt-16">
        <div className="card flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="max-w-xl">
            <h2 className="text-xl font-semibold sm:text-2xl">Buying for a clinic or hospital?</h2>
            <p className="mt-2 text-muted">
              Beds, patient monitors, oxygen concentrators or a bulk medicine order: send us your list
              and we&apos;ll come back with prices and delivery.
            </p>
          </div>
          <Link href="/quote" className="btn btn-primary shrink-0 !px-6 !py-3">Send your list</Link>
        </div>
      </section>

      {/* News & offers */}
      {posts.length > 0 && (
        <section className="container-page pt-12 sm:pt-16">
          <div className="flex items-end justify-between">
            <h2 className="text-2xl font-semibold sm:text-3xl">News &amp; offers</h2>
            <Link href="/news" className="text-sm font-semibold text-brand hover:underline">
              See all →
            </Link>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        </section>
      )}

      {/* Our night shop sign in 3D */}
      <div className="mt-12 sm:mt-16">
        <StorefrontSign />
      </div>

      <AboutSection />
    </>
  );
}
