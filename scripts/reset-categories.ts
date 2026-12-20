// Replaces every category with the 13 in src/lib/categories.ts, moves each
// product into the closest new one, then deletes the old categories.
//   npx tsx scripts/reset-categories.ts         -> only shows what would change
//   npx tsx scripts/reset-categories.ts --yes   -> does it
// Safe to run again: categories that already exist keep their picture.
// Anything that lands in the wrong place can be moved on the product's admin page.
import { db } from "../src/lib/db";
import { CATEGORIES, pickCategory } from "../src/lib/categories";

const really = process.argv.includes("--yes");

async function main() {
  const host = (process.env.DATABASE_URL ?? "").replace(/^.*@/, "").replace(/\/.*$/, "");
  console.log(`Database: ${host}\n`);

  const [oldCats, products] = await Promise.all([
    db.category.findMany({ orderBy: { name: "asc" } }),
    db.product.findMany({
      select: { id: true, name: true, description: true, kind: true, category: { select: { slug: true, name: true } } },
      orderBy: { name: "asc" },
    }),
  ]);
  const keep = new Set(CATEGORIES.map((c) => c.slug));
  const names = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c.name]));
  const goners = oldCats.filter((c) => !keep.has(c.slug));

  const moves = products.map((p) => ({
    ...p,
    to: pickCategory({ name: p.name, description: p.description, kind: p.kind, oldCategory: p.category.slug }),
  }));

  console.log("New categories:");
  for (const c of CATEGORIES) {
    const n = moves.filter((m) => m.to === c.slug).length;
    console.log(`  ${c.name.padEnd(28)} ${n} product${n === 1 ? "" : "s"}`);
  }
  console.log(`\nOld categories to delete: ${goners.map((c) => c.name).join(", ") || "none"}\n`);
  console.log("Products:");
  for (const m of moves) console.log(`  ${m.name.slice(0, 48).padEnd(50)} ${m.category.name}  =>  ${names[m.to]}`);

  if (!really) {
    console.log("\nNothing changed. Run again with --yes to do this.");
    return;
  }

  await db.$transaction(async (tx) => {
    const ids: Record<string, string> = {};
    for (const [i, c] of CATEGORIES.entries()) {
      const row = await tx.category.upsert({
        where: { slug: c.slug },
        update: { name: c.name, kind: c.kind, sortOrder: i },
        create: { name: c.name, slug: c.slug, kind: c.kind, sortOrder: i },
      });
      ids[c.slug] = row.id;
    }
    for (const m of moves) await tx.product.update({ where: { id: m.id }, data: { categoryId: ids[m.to] } });
    await tx.category.deleteMany({ where: { slug: { notIn: [...keep] } } });
  }, { timeout: 60_000 });

  console.log(`\nDone. ${products.length} products regrouped, ${goners.length} old categories deleted.`);
  console.log("The live site picks this up within 5 minutes (or straight away after the next deploy).");
}

main().finally(() => db.$disconnect());
