import Link from "next/link";
import { db } from "@/lib/db";
import { livePostWhere, safeUrl } from "@/lib/posts";

// Thin bar at the very top of every page, fed by a post with "Show in top banner" ticked.
export default async function AnnouncementBar() {
  let post;
  try {
    post = await db.post.findFirst({
      where: { ...livePostWhere(), showBanner: true },
      orderBy: { publishedAt: "desc" },
    });
  } catch {
    return null; // never let the banner break the page
  }
  if (!post) return null;

  const href = safeUrl(post.ctaUrl) ?? `/news/${post.slug}`;
  const label = post.ctaLabel || "Details";
  const external = href.startsWith("http");

  return (
    <div className="announce">
      <div className="wrap announce__inner">
        <strong>{post.title}</strong>
        {post.summary && <span className="announce__text">{post.summary}</span>}
        {external ? (
          <a href={href} target="_blank" rel="noopener">
            {label}
          </a>
        ) : (
          <Link href={href}>{label}</Link>
        )}
      </div>
    </div>
  );
}
