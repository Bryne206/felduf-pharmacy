import type { MetadataRoute } from "next";
import { publicSiteUrl } from "@/lib/publicUrl";

export default function robots(): MetadataRoute.Robots {
  const base = publicSiteUrl();
  // Only the live site should be in Google, not preview deploys.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/account", "/cart", "/checkout", "/order/", "/track"],
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
