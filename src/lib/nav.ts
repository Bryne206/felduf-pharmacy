import { unstable_cache } from "next/cache";
import { db } from "./db";

export type NavCategory = { id: string; name: string; slug: string; kind: "MEDICINE" | "EQUIPMENT"; image: string | null; uploaded: boolean };

// Categories for the header menu, the home page rail and the shop's filter row,
// in the order set in admin. Each shows the picture uploaded in admin; one
// without a picture borrows the photo of its newest product, if any.
export const getNavCategories = unstable_cache(
  async (): Promise<NavCategory[]> => {
    try {
      const cats = await db.category.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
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
        image: c.imageUrl || c.products[0]?.imageUrl || null,
        uploaded: !!c.imageUrl,
      }));
    } catch {
      return [];
    }
  },
  ["nav-categories"],
  { revalidate: 300, tags: ["site", "categories"] },
);
