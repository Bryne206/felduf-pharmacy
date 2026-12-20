import type { AuditLog } from "@prisma/client";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";

// Turns audit log rows ("order.status", "auth.login", ...) into plain sentences
// such as "marked order FD-5NX as delivered", with a link where one helps.

export type ActivityLine = {
  id: string;
  createdAt: Date;
  who: string; // the person's name, or their email if the account is gone
  whoId: string | null;
  text: string; // starts lower case, reads after the name: "signed in"
  href?: string;
};

const STATUS: Record<string, string> = {
  PENDING_PAYMENT: "awaiting payment",
  PAID: "paid",
  PROCESSING: "preparing",
  OUT_FOR_DELIVERY: "out for delivery",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
};
const QUOTE: Record<string, string> = { NEW: "new", CONTACTED: "contacted", CLOSED: "closed" };
const EXPORTS: Record<string, string> = { orders: "orders", "order-items": "order items", quotes: "quote requests" };

type D = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => (typeof v === "number" ? v : 0);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export async function describeActivity(rows: AuditLog[]): Promise<ActivityLine[]> {
  const ids = (actions: string[]) => [...new Set(rows.filter((r) => actions.includes(r.action) && r.target).map((r) => r.target!))];
  const productIds = ids(["product.create", "product.update", "product.hide", "product.delete", "batch.add", "batch.delete"]);
  const zoneIds = ids(["zone.delete", "zone.deactivate"]);
  const quoteIds = ids(["quote.status"]);
  const refs = ids(["order.status", "order.mark-paid", "order.payment-reverted"]);
  const emails = [...new Set(rows.map((r) => r.userEmail).concat(ids(["staff.create", "staff.update", "staff.profile"])))];

  const [users, products, zones, quotes, orders] = await Promise.all([
    db.user.findMany({ where: { email: { in: emails } }, select: { id: true, email: true, name: true } }),
    productIds.length ? db.product.findMany({ where: { id: { in: productIds } }, select: { id: true, name: true } }) : [],
    zoneIds.length ? db.deliveryZone.findMany({ where: { id: { in: zoneIds } }, select: { id: true, name: true } }) : [],
    quoteIds.length ? db.quoteRequest.findMany({ where: { id: { in: quoteIds } }, select: { id: true, name: true } }) : [],
    refs.length ? db.order.findMany({ where: { reference: { in: refs } }, select: { id: true, reference: true } }) : [],
  ]);
  const user = new Map(users.map((u) => [u.email, u]));
  const product = new Map(products.map((p) => [p.id, p.name]));
  const zone = new Map(zones.map((z) => [z.id, z.name]));
  const quote = new Map(quotes.map((q) => [q.id, q.name]));
  const order = new Map(orders.map((o) => [o.reference, o.id]));

  return rows.map((r) => {
    const d = (r.details && typeof r.details === "object" && !Array.isArray(r.details) ? r.details : {}) as D;
    const t = r.target ?? "";
    const actor = user.get(r.userEmail);
    const personName = (email: string) => user.get(email)?.name ?? email;
    const personHref = (email: string) => (user.get(email) ? `/admin/staff/${user.get(email)!.id}` : undefined);
    const productName = str(d.name) || product.get(t) || "a product";
    const productHref = product.has(t) ? `/admin/products/${t}` : undefined;
    const orderHref = order.has(t) ? `/admin/orders/${order.get(t)}` : undefined;

    let text: string;
    let href: string | undefined;
    switch (r.action) {
      case "auth.login": text = "signed in"; break;
      case "staff.setup-owner": text = "set up the owner account"; break;
      case "staff.change-password": text = "changed their password"; break;
      case "staff.sign-out-everywhere": text = "signed out on all devices"; break;
      case "staff.create":
        text = `added ${personName(t)} as ${d.role === "OWNER" ? "an owner" : "staff"}`;
        href = personHref(t);
        break;
      case "staff.update": {
        const bits = [d.role === "OWNER" ? "owner" : "staff", d.active === false ? "turned off" : "active"];
        if (d.passwordReset) bits.push("new password");
        text = `changed ${personName(t)}'s access (${bits.join(", ")})`;
        href = personHref(t);
        break;
      }
      case "staff.profile":
        text = t === r.userEmail ? "updated their profile" : `updated ${personName(t)}'s profile`;
        href = personHref(t);
        break;
      case "order.status":
        text = `marked order ${t} as ${STATUS[str(d.to)] ?? str(d.to).toLowerCase()}`;
        href = orderHref;
        break;
      case "order.mark-paid":
        text = `confirmed ${d.totalMinor ? `${formatMoney(num(d.totalMinor))} ` : ""}payment for order ${t}`;
        href = orderHref;
        break;
      case "order.payment-reverted":
        text = `re-checked order ${t}: Paystack says it was not paid`;
        href = orderHref;
        break;
      case "product.create": text = `added ${productName}`; href = productHref; break;
      case "product.update": text = `edited ${productName}`; href = productHref; break;
      case "product.hide": text = `hid ${productName} from the shop`; href = productHref; break;
      case "product.delete": text = `deleted ${productName}`; break;
      case "batch.add":
        text = `added ${num(d.quantity)} ${productName} to stock${d.batchNo ? ` (batch ${str(d.batchNo)})` : ""}`;
        href = productHref;
        break;
      case "batch.delete":
        text = `removed batch ${str(d.batchNo)} of ${productName}`;
        href = productHref;
        break;
      case "category.create": text = `added the ${t} category`; href = "/admin/categories"; break;
      case "category.update": text = `edited the ${t} category`; href = "/admin/categories"; break;
      case "category.delete": text = `deleted the ${t} category`; break;
      case "zone.create": text = `added delivery zone ${t}`; href = "/admin/zones"; break;
      case "zone.update": text = `edited delivery zone ${t}`; href = "/admin/zones"; break;
      case "zone.deactivate": text = `turned off delivery zone ${str(d.name) || zone.get(t) || ""}`.trim(); href = "/admin/zones"; break;
      case "zone.delete": text = `deleted delivery zone ${str(d.name)}`.trim(); break;
      case "quote.status": {
        const who = str(d.name) || quote.get(t);
        text = `marked ${who ? `${who}'s quote request` : "a quote request"} as ${QUOTE[str(d.status)] ?? str(d.status).toLowerCase()}`;
        href = "/admin/quotes";
        break;
      }
      case "post.create": text = `posted "${str(d.title)}"`; href = `/admin/news/${t}`; break;
      case "post.update": text = `edited the post "${str(d.title)}"`; href = `/admin/news/${t}`; break;
      case "post.delete": text = `deleted the post "${t}"`; break;
      case "site.about": text = "edited the About us page"; href = "/admin/about"; break;
      case "data.export": text = `downloaded ${EXPORTS[t] ?? t} as a spreadsheet`; break;
      case "data.wipe": {
        const parts = [d.orders != null && plural(num(d.orders), "order"), d.quotes != null && plural(num(d.quotes), "quote request")].filter(Boolean);
        text = parts.length ? `permanently deleted ${parts.join(" and ")}` : "deleted records";
        break;
      }
      default:
        text = `${r.action.replace(/[.-]/g, " ")}${t ? ` ${t}` : ""}`;
    }
    return { id: r.id, createdAt: r.createdAt, who: actor?.name ?? r.userEmail, whoId: actor?.id ?? null, text, href };
  });
}

// "5 min ago", "3 h ago", then "19 Dec, 10:47"
export function activityTime(d: Date, now = new Date()) {
  const m = Math.round((now.getTime() - d.getTime()) / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  if (m < 12 * 60) return `${Math.round(m / 60)} h ago`;
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Accra" });
}
