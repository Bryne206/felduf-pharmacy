import { unstable_cache } from "next/cache";
import { db } from "./db";

export type NavCategory = { id: string; name: string; slug: string; kind: "MEDICINE" | "EQUIPMENT"; image: string | null };

// Categories for the header menu and the home page rail. Each one borrows the
// photo of its newest product that has one, so no extra uploads are needed.
export const getNavCategories = unstable_cache(
  async (): Promise<NavCategory[]> => {
    try {
      const cats = await db.category.findMany({
        orderBy: { name: "asc" },
        include: {
          products: {
            where: { published: true, imageUrl: { not: null } },
            orderBy: { createdAt: "desc" },
            select: { imageUrl: true },
            take: 1,
          },
        },
      });
      return cats.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        kind: c.kind,
        image: c.products[0]?.imageUrl || null,
      }));
    } catch {
      return [];
    }
  },
  ["nav-categories"],
  { revalidate: 300, tags: ["site", "categories"] },
);
