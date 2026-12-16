import Link from "next/link";
import { db } from "@/lib/db";
import { livePostWhere } from "@/lib/posts";
import PostCard from "@/components/PostCard";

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
    <div className="wrap page">
      <h1>News &amp; offers</h1>
      <p className="muted" style={{ marginTop: "0.5rem" }}>Promotions, new stock and updates from our pharmacy.</p>

      <div className="tabs">
        {tabs.map((t) => (
          <Link
            key={t.label}
            href={t.href}
            className={`filter-tab${t.active ? " is-active" : ""}`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {posts.length === 0 ? (
        <div className="box empty-state" style={{ marginTop: "2rem" }}>Nothing here yet. Please check back soon.</div>
      ) : (
        <div className="post-grid" style={{ marginTop: "2rem" }}>
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      )}
    </div>
  );
}
