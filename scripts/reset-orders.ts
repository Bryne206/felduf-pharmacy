// Deletes test orders and puts their reserved stock back.
//   npx tsx scripts/reset-orders.ts unpaid        -> only unpaid or cancelled orders
//   npx tsx scripts/reset-orders.ts all           -> every order and every quote request
// Add --yes to actually delete. Without it, it only shows what would be deleted.
// (The owner can also do this from the admin: Data page.)
import { db } from "../src/lib/db";
import { wipe } from "../src/lib/wipe";

const mode = process.argv[2];
const really = process.argv.includes("--yes");

async function main() {
  if (mode !== "all" && mode !== "unpaid") {
    console.log('Say which: "all" or "unpaid". Example: npx tsx scripts/reset-orders.ts unpaid');
    process.exit(1);
  }
  const where =
    mode === "all" ? {} : { OR: [{ paymentStatus: "UNPAID" as const }, { status: "CANCELLED" as const }] };
  const [orders, quotes] = await Promise.all([
    db.order.findMany({ where, select: { reference: true, status: true, paymentStatus: true, customerName: true } }),
    mode === "all" ? db.quoteRequest.count() : Promise.resolve(0),
  ]);
  const host = (process.env.DATABASE_URL ?? "").replace(/^.*@/, "").replace(/\/.*$/, "");
  console.log(`Database: ${host}`);
  console.log(`Orders to delete: ${orders.length}${mode === "all" ? `, quote requests: ${quotes}` : ""}`);
  for (const o of orders.slice(0, 20)) console.log(`  ${o.reference}  ${o.status}  ${o.paymentStatus}  ${o.customerName}`);
  if (orders.length > 20) console.log(`  …and ${orders.length - 20} more`);
  if (!really) {
    console.log("\nNothing deleted. Run again with --yes to delete these.");
    return;
  }
  const r = await wipe(mode === "all" ? ["orders", "quotes"] : ["unpaid-orders"]);
  console.log(`\nDeleted ${r.orders} orders and ${r.quotes} quote requests. Stock restored.`);
}

main().finally(() => db.$disconnect());
