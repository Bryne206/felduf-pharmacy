import Link from "next/link";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { livePostWhere, safeUrl } from "@/lib/posts";

// Cached for 5 minutes (and refreshed whenever a post is saved), so this
// doesn't query the database on every page view.
const getBannerPost = unstable_cache(
  () =>
    db.post.findFirst({
      where: { ...livePostWhere(), showBanner: true },
      orderBy: { publishedAt: "desc" },
    }),
  ["banner-post"],
  { revalidate: 300, tags: ["posts"] },
);

// Thin bar at the very top of every page, fed by a post with "Show in top banner" ticked.
export default async function AnnouncementBar() {
  let post;
  try {
    post = await getBannerPost();
  } catch {
    return null; // never let the banner break the page
  }
  if (!post) return null;

  const href = safeUrl(post.ctaUrl) ?? `/news/${post.slug}`;
  const label = post.ctaLabel || "Details";
  const external = href.startsWith("http");

  return (
    <div className="bg-felduf-gradient text-white dark:bg-none dark:bg-[#323C4B] dark:text-[#DCE6F2]">
      <div className="container-page flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 py-2 text-center text-sm">
        <span className="font-semibold">{post.title}</span>
        {post.summary && <span className="hidden text-white/85 md:inline">{post.summary}</span>}
        {external ? (
          <a href={href} target="_blank" rel="noopener" className="font-semibold underline underline-offset-2">
            {label} →
          </a>
        ) : (
          <Link href={href} className="font-semibold underline underline-offset-2">
            {label} →
          </Link>
        )}
      </div>
    </div>
  );
}
