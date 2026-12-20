import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { livePostWhere } from "@/lib/posts";
import { publicSiteUrl } from "@/lib/publicUrl";

// Rebuilt at most once an hour, so new products show up without a deploy.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = publicSiteUrl();
  const pages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/shop`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/news`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/quote`, changeFrequency: "monthly", priority: 0.4 },
  ];

  try {
    const [products, posts] = await Promise.all([
      db.product.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }),
      db.post.findMany({ where: livePostWhere(), select: { slug: true, updatedAt: true } }),
    ]);
    for (const p of products) {
      pages.push({ url: `${base}/product/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "weekly", priority: 0.8 });
    }
    for (const p of posts) {
      pages.push({ url: `${base}/news/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "monthly", priority: 0.5 });
    }
  } catch (err) {
    // If the database is unreachable, still serve the main pages.
    console.error("sitemap: could not load products/posts", err);
  }
  return pages;
}
