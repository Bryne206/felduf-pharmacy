import Link from "next/link";
import type { Post } from "@prisma/client";

export const fmtDate = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function PostCard({ post }: { post: Post }) {
  const promo = post.kind === "PROMO";
  return (
    <Link href={`/news/${post.slug}`} className="post-card">
      <div className="post-card__media">
        {post.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.imageUrl} alt="" loading="lazy" />
        ) : (
          <div className="post-card__blank">{promo ? "Offer" : "News"}</div>
        )}
      </div>
      <div className="post-card__body">
        <div className="post-card__meta">
          <span className={`tag ${promo ? "tag--accent" : ""}`}>{promo ? "Offer" : "News"}</span>
          <span>{fmtDate(post.publishedAt)}</span>
        </div>
        <h3>{post.title}</h3>
        {post.summary && <p className="post-card__summary">{post.summary}</p>}
        <span className="post-card__more">Read more</span>
      </div>
    </Link>
  );
}
