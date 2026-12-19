import { unstable_cache } from "next/cache";
import { db } from "./db";
import { config } from "./config";

export type About = {
  title: string;
  summary: string; // shown on the home page
  body: string; // full text on /about; blank line = new paragraph
  imageUrl: string; // background photo
  showOnHome: boolean;
};

export const DEFAULT_ABOUT: About = {
  title: `About ${config.name}`,
  summary:
    "We are a pharmacy in Offinso-Boamang. We sell medicines, supplements and medical equipment to families, clinics and hospitals, and deliver around the area.",
  body:
    "We are a pharmacy in Offinso-Boamang, Ghana. We sell everyday medicines, supplements and medical equipment to families, clinics and hospitals.\n\nWe buy only from licensed suppliers and record the batch and expiry date of everything we stock.\n\nIf you are not sure what you need, call or WhatsApp us and a pharmacist will help.",
  imageUrl: "/images/hero-pharmacy.webp",
  showOnHome: true,
};

// Only internal paths or https links can be used as pictures.
export function safeImageUrl(u: string | null | undefined) {
  const s = (u ?? "").trim();
  if (s.startsWith("/") && !s.startsWith("//")) return s;
  if (/^https:\/\/[^\s"'()<>]+$/i.test(s)) return s;
  return "";
}

// Cached; saving in the admin refreshes it straight away (tag "site").
export const getAbout = unstable_cache(
  async (): Promise<About> => {
    try {
      const row = await db.siteContent.findUnique({ where: { key: "about" } });
      return { ...DEFAULT_ABOUT, ...((row?.value as Partial<About> | null) ?? {}) };
    } catch {
      return DEFAULT_ABOUT;
    }
  },
  ["site-about"],
  { revalidate: 3600, tags: ["site"] },
);
