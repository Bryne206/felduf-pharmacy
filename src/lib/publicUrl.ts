// The public address of the live site, for the sitemap and robots file.
// SITE_URL wins; on Vercel we fall back to the project's production address.
export function publicSiteUrl() {
  const explicit = process.env.SITE_URL;
  if (explicit && !explicit.includes("localhost")) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return (explicit ?? "http://localhost:3000").replace(/\/+$/, "");
}
