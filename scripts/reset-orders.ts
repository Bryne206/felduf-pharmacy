// Deletes test orders and puts their reserved stock back.
//   npx tsx scripts/reset-orders.ts unpaid        -> only unpaid or cancelled orders
//   npx tsx scripts/reset-orders.ts all           -> every order and every quote request
// Add --yes to actually delete. Without it, it only shows what would be deleted.
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const mode = process.argv[2];
const really = process.argv.includes("--yes");

type Allocation = { batchId: string; qty: number };

async function main() {
  if (mode !== "all" && mode !== "unpaid") {
    console.log('Say which: "all" or "unpaid". Example: npx tsx scripts/reset-orders.ts unpaid');
    process.exit(1);
  }
  const where =
    mode === "all"
      ? {}
      : { OR: [{ paymentStatus: "UNPAID" as const }, { status: "CANCELLED" as const }] };

  const orders = await db.order.findMany({ where, include: { items: true } });
  const quotes = mode === "all" ? await db.quoteRequest.count() : 0;
  const host = (process.env.DATABASE_URL ?? "").replace(/^.*@/, "").replace(/\/.*$/, "");
  console.log(`Database: ${host}`);
  console.log(`Orders to delete: ${orders.length}${mode === "all" ? `, quote requests: ${quotes}` : ""}`);
  for (const o of orders.slice(0, 20)) {
    console.log(`  ${o.reference}  ${o.status}  ${o.paymentStatus}  ${o.customerName}`);
  }
  if (orders.length > 20) console.log(`  …and ${orders.length - 20} more`);

  if (!really) {
    console.log("\nNothing deleted. Run again with --yes to delete these.");
    return;
  }

  await db.$transaction(
    async (tx) => {
      for (const o of orders) {
        // Cancelled orders already gave their stock back.
        if (o.status !== "CANCELLED") {
          for (const item of o.items) {
            for (const a of (item.allocations ?? []) as unknown as Allocation[]) {
              await tx.batch.updateMany({ where: { id: a.batchId }, data: { quantity: { increment: a.qty } } });
            }
          }
        }
      }
      await tx.order.deleteMany({ where: { id: { in: orders.map((o) => o.id) } } }); // items go with them
      if (mode === "all") await tx.quoteRequest.deleteMany({});
    },
    { timeout: 120_000 },
  );
  console.log(`\nDeleted ${orders.length} orders${mode === "all" ? ` and ${quotes} quote requests` : ""}. Stock restored.`);
}

main().finally(() => db.$disconnect());
