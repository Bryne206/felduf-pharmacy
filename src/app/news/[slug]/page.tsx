import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { livePostWhere, safeUrl } from "@/lib/posts";
import { fmtDate } from "@/components/PostCard";

export const dynamic = "force-dynamic";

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
    <article className="wrap wrap--narrow page">
      <Link href="/news" className="back-link">Back to news &amp; offers</Link>

      <div className="post-meta">
        <span className={`tag ${post.kind === "PROMO" ? "tag--accent" : ""}`}>
          {post.kind === "PROMO" ? "Offer" : "News"}
        </span>
        <span>{fmtDate(post.publishedAt)}</span>
      </div>

      <h1 className="post-title">{post.title}</h1>
      {post.summary && <p className="post-lead">{post.summary}</p>}
      {post.kind === "PROMO" && post.endsAt && (
        <p className="post-valid">Valid until {fmtDate(post.endsAt)}</p>
      )}

      {post.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.imageUrl} alt="" className="post-image" />
      )}

      <div className="post-body stack">
        {paragraphs.map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>

      {href && (
        <div className="post-cta">
          {external ? (
            <a href={href} target="_blank" rel="noopener" className="btn btn--primary btn--large">
              {post.ctaLabel || "Learn more"}
            </a>
          ) : (
            <Link href={href} className="btn btn--primary btn--large">
              {post.ctaLabel || "Learn more"}
            </Link>
          )}
        </div>
      )}
    </article>
  );
}
