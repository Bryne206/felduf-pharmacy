import Link from "next/link";
import { db } from "@/lib/db";
import { stockOf } from "@/lib/stock";
import { livePostWhere } from "@/lib/posts";
import PostCard from "@/components/PostCard";
import AboutSection from "@/components/AboutSection";
import StorefrontSign from "@/components/StorefrontSign";
import ProductCard from "@/components/ProductCard";
import { EquipmentIcon, PillIcon, ShieldIcon, TruckIcon, PhoneIcon } from "@/components/Icons";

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
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-slate-600 text-white min-h-[26rem] md:min-h-[34rem]">
        {/* Background Image */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/hero-pharmacy.webp')" }}
        />

        {/* Dark/Gradient Overlay for Readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/75 to-slate-900/40" />

        {/* Hero Content (kept above the overlay with relative z-10) */}
        <div className="relative z-10 px-6 py-16 md:px-12 md:py-24 max-w-2xl">
          <p className="text-sm font-medium text-sky-300 dark:text-[#A9C8EC]">
            Felduf · Licensed pharmacy · Pay online · We deliver
          </p>
          <h1 className="mt-7 mb-8 text-4xl font-bold tracking-tight sm:text-5xl">
            Medicines and medical equipment, delivered to your door.
          </h1>
          <p className="mt-4 text-base text-slate-200">
            Order everyday medicines or equip your clinic. Pay securely with mobile money or card, and we bring it to you.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/shop" className="btn btn-primary !px-6 !py-3">Shop now</Link>
            <Link href="/quote" className="btn !px-6 !py-3 border border-white/60 text-white hover:bg-white/10">
              Request a quote
            </Link>
          </div>
        </div>
      </section>

      {/* Trust */}
      <section className="container-page grid gap-3 py-4 sm:grid-cols-3 sm:gap-4">
        {[
          { Icon: ShieldIcon, t: "Genuine products", d: "Sourced from licensed suppliers, with batch and expiry tracking." },
          { Icon: TruckIcon, t: "Delivered to you", d: "Simple delivery fees by area, free above a set order value." },
          { Icon: PhoneIcon, t: "Real people to talk to", d: "Call or WhatsApp us for advice, bulk orders and hospital quotes." },
        ].map(({ Icon, t, d }) => (
          <div key={t} className="card flex gap-3 p-4 sm:gap-4 sm:p-5">
            <Icon className="h-8 w-8 shrink-0 text-brand" />
            <div>
              <p className="font-semibold">{t}</p>
              <p className="mt-1 text-sm text-muted">{d}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="container-page py-10 sm:py-14">
          <h2 className="text-2xl font-semibold sm:text-3xl">Shop by category</h2>
          <div className="mt-6 flex flex-wrap gap-3">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/shop?category=${c.slug}`}
                className="btn btn-ghost"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured */}
      <section className="container-page pb-6">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-semibold sm:text-3xl">New arrivals</h2>
          <Link href="/shop" className="text-sm font-semibold text-brand hover:underline">
            View all →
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
      </section>

      {/* News & offers */}
      {posts.length > 0 && (
        <section className="container-page pt-10 sm:pt-14">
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

      {/* Our night shop sign in 3D: builds itself when scrolled into view */}
      <div className="mt-10 sm:mt-14">
        <StorefrontSign />
      </div>

      <AboutSection />

      {/* Hospital CTA */}
      <section className="container-page py-10 sm:py-14">
        <div className="overflow-hidden rounded-3xl bg-felduf-gradient p-6 text-white text-sign-shadow sm:p-12 dark:bg-none dark:bg-[#26303E] dark:ring-1 dark:ring-white/10 dark:[text-shadow:none]">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold sm:text-4xl">Equipping a clinic or hospital?</h2>
            <p className="mt-4 text-white/70">
              Tell us what you need , beds, patient monitors, oxygen
              concentrators and more. We reply with a quote, usually the same day.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/quote" className="btn bg-white text-ink-fixed hover:bg-[#E4F0FD]">Request a quote</Link>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container-page pb-6">
        <h2 className="text-center text-2xl font-semibold sm:text-3xl">How it works</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            { icon: "step-choose", title: "Choose your items" },
            { icon: "step-pay", title: "Pay online or on delivery" },
            { icon: "step-deliver", title: "We deliver to your door" },
          ].map((st) => (
            <li key={st.title} className="card flex items-center gap-4 p-4 text-left sm:block sm:p-6 sm:text-center">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-soft sm:mx-auto sm:h-14 sm:w-14">
                {/* To use your own icon, replace the file in public/icons with the same name */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/icons/${st.icon}.svg`} alt="" className="h-6 w-6 sm:h-7 sm:w-7" />
              </span>
              <p className="font-semibold sm:mt-3">{st.title}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}