import type { MetadataRoute } from "next";
import { config } from "@/lib/config";

// Makes "Add to Home Screen" / "Install app" open the shop like a real app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: config.name,
    short_name: "Felduf",
    description:
      "Order genuine medicines and hospital equipment online. Pay with mobile money or card and we deliver.",
    start_url: "/?source=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FFFFFF",
    theme_color: "#1F6AD2",
    categories: ["medical", "health", "shopping"],
    icons: [
      { src: "/icons/app/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/app/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/app/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/app/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Shop", url: "/shop", icons: [{ src: "/icons/app/icon-192.png", sizes: "192x192" }] },
      { name: "Track my order", url: "/track", icons: [{ src: "/icons/app/icon-192.png", sizes: "192x192" }] },
      { name: "My account", url: "/account", icons: [{ src: "/icons/app/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
