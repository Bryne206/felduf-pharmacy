/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Permissions-Policy", value: "geolocation=(), microphone=(), payment=()" },
          // Only the safe parts of a CSP, so nothing on the site can break
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
        ],
      },
      {
        // The service worker must always be re-checked, so updates reach phones quickly
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
      {
        // Shop photos and brand files: the browser keeps them for a week and quietly
        // re-checks in the background after that, so moving between pages never
        // re-downloads them. Replacing a file under the same name shows up within a week
        // (or straight away for anyone whose copy is older than that).
        source: "/:dir(images|brand|icons)/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }],
      },
      {
        // Admin pages are never kept in the browser's back/forward memory
        source: "/admin/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
  // The site uses plain <img> tags, so Next's image optimizer isn't needed.
  // Leaving it open to every host ("**") let anyone run images through it on
  // your Vercel bill, so no outside hosts are allowed.
  images: {
    remotePatterns: [],
  },
  experimental: {
    // Prescription uploads (max 5 MB) travel through a server action.
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default nextConfig;