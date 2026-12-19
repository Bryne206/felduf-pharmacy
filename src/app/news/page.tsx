import Link from "next/link";
import { db } from "@/lib/db";
import { livePostWhere } from "@/lib/posts";
import PostCard from "@/components/PostCard";
import BackBar from "@/components/BackBar";

export const metadata = { title: "News & offers" };
export const dynamic = "force-dynamic";

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const { kind } = await searchParams;
  const filter = kind === "PROMO" || kind === "NEWS" ? kind : undefined;
  const posts = await db.post.findMany({
    where: { ...livePostWhere(), ...(filter && { kind: filter }) },
    orderBy: { publishedAt: "desc" },
    take: 60,
  });

  const tabs = [
    { href: "/news", label: "All", active: !filter },
    { href: "/news?kind=PROMO", label: "Offers", active: filter === "PROMO" },
    { href: "/news?kind=NEWS", label: "News", active: filter === "NEWS" },
  ];

  return (
    <div className="container-page py-10">
      <BackBar crumbs={[{ label: "Home", href: "/" }, { label: "News & offers" }]} className="mb-6" />
      <h1 className="text-3xl font-semibold sm:text-4xl">News &amp; offers</h1>
      <p className="mt-2 text-muted">Promotions, new stock and updates from our pharmacy.</p>

      <div className="mt-6 flex gap-2">
        {tabs.map((t) => (
          <Link
            key={t.label}
            href={t.href}
            className={`btn ${t.active ? "btn-primary" : "btn-ghost"} !py-1.5`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {posts.length === 0 ? (
        <div className="card mt-8 p-10 text-center text-muted">Nothing here yet. Please check back soon.</div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      )}
    </div>
  );
}
