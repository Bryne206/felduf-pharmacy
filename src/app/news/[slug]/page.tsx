import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { livePostWhere, safeUrl } from "@/lib/posts";
import { fmtDate } from "@/components/PostCard";
import SafeImg from "@/components/SafeImg";
import BackBar from "@/components/BackBar";

// Cached and refreshed every minute; admin changes refresh it straight away.
export const revalidate = 60;
// Pages are built the first time someone opens them, then cached.
export async function generateStaticParams() {
  return [];
}

type Params = { params: Promise<{ slug: string }> };

async function getPost(slug: string) {
  return db.post.findFirst({ where: { slug, ...livePostWhere() } });
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return {};
  return { title: post.title, description: post.summary || undefined };
}

export default async function PostPage({ params }: Params) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const href = safeUrl(post.ctaUrl);
  const external = href?.startsWith("http");
  const paragraphs = post.body.split(/\n\s*\n/).filter(Boolean);

  return (
    <article className="container-page max-w-3xl py-10">
      <BackBar
        fallback="/news"
        crumbs={[
          { label: "Home", href: "/" },
          { label: "News & offers", href: "/news" },
          { label: post.title },
        ]}
      />

      <div className="mt-4 flex items-center gap-3">
        <span className={`badge ${post.kind === "PROMO" ? "bg-accent text-ink-fixed" : "bg-brand-soft text-brand"}`}>
          {post.kind === "PROMO" ? "Offer" : "News"}
        </span>
        <span className="text-sm text-muted">{fmtDate(post.publishedAt)}</span>
      </div>

      <h1 className="mt-3 text-3xl font-semibold leading-tight sm:text-4xl">{post.title}</h1>
      {post.summary && <p className="mt-3 text-lg text-muted">{post.summary}</p>}
      {post.kind === "PROMO" && post.endsAt && (
        <p className="mt-3 inline-block rounded-full bg-brand-soft px-3 py-1 text-sm font-medium text-brand">
          Valid until {fmtDate(post.endsAt)}
        </p>
      )}

      {post.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <SafeImg src={post.imageUrl} alt="" className="card mt-8 w-full object-cover" />
      )}

      <div className="mt-8 space-y-4 leading-relaxed">
        {paragraphs.map((para, i) => (
          <p key={i} className="whitespace-pre-line">{para}</p>
        ))}
      </div>

      {href && (
        <div className="mt-8">
          {external ? (
            <a href={href} target="_blank" rel="noopener" className="btn btn-primary !px-7 !py-3">
              {post.ctaLabel || "Learn more"}
            </a>
          ) : (
            <Link href={href} className="btn btn-primary !px-7 !py-3">
              {post.ctaLabel || "Learn more"}
            </Link>
          )}
        </div>
      )}
    </article>
  );
}
