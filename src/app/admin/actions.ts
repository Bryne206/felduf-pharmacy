"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Prisma, type OrderStatus, type QuoteStatus } from "@prisma/client";
import { db } from "@/lib/db";
import {
  checkPassword,
  createSession,
  destroySession,
  requireAdmin,
} from "@/lib/auth";
import { cancelOrder, markPaid } from "@/lib/orders";
import { parseMoney } from "@/lib/money";
import { sendOrderEmail } from "@/lib/mail";
import { safeUrl } from "@/lib/posts";
import { saveProductImage } from "@/lib/storage";
import { allow, clearLimit } from "@/lib/ratelimit";

/* ---------- Auth ---------- */

export async function login(formData: FormData) {
  // 8 tries per 15 minutes per visitor, so passwords can't be guessed endlessly
  if (!(await allow("login", 8, 15 * 60))) redirect("/admin/login?error=locked");
  const password = String(formData.get("password") ?? "");
  if (!checkPassword(password)) redirect("/admin/login?error=1");
  await clearLimit("login");
  await createSession();
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

// "Back to website" also signs you out, so pressing Back can't reopen the admin.
export async function leaveAdmin() {
  await destroySession();
  redirect("/");
}

/* ---------- Orders ---------- */

const STATUSES: OrderStatus[] = [
  "PENDING_PAYMENT",
  "PAID",
  "PROCESSING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

export async function updateOrderStatus(orderId: string, formData: FormData) {
  await requireAdmin();
  const status = String(formData.get("status")) as OrderStatus;
  if (!STATUSES.includes(status)) return;

  if (status === "CANCELLED") {
    await cancelOrder(orderId);
  } else {
    const order = await db.order.update({
      where: { id: orderId },
      data: { status },
      include: { items: true },
    });
    if (status === "PROCESSING") {
      await sendOrderEmail(order, "Your order is being prepared");
    } else if (status === "OUT_FOR_DELIVERY") {
      await sendOrderEmail(order, "Your order is on its way");
    } else if (status === "DELIVERED") {
      await sendOrderEmail(order, "Your order was delivered");
    }
  }
  revalidatePath("/admin", "layout");
}

// For bank transfers: confirm you have seen the money.
export async function confirmPayment(orderId: string) {
  await requireAdmin();
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (order) await markPaid(order.reference);
  revalidatePath("/admin", "layout");
}

/* ---------- Products ---------- */

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function parseSpecs(text: string) {
  const specs: Record<string, string> = {};
  for (const line of text.split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) {
      const k = line.slice(0, i).trim();
      const v = line.slice(i + 1).trim();
      if (k && v) specs[k] = v;
    }
  }
  return Object.keys(specs).length ? specs : null;
}

const str = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim();
  return s || null;
};

export async function saveProduct(productId: string | null, formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const categoryId = String(formData.get("categoryId") ?? "");
  const price = parseMoney(formData.get("price"));
  const quoteOnly = formData.get("quoteOnly") === "on";
  if (!name || !categoryId || (price === null && !quoteOnly)) {
    redirect(`/admin/products/${productId ?? "new"}?error=1`);
  }

  const kind = formData.get("kind") === "EQUIPMENT" ? "EQUIPMENT" : "MEDICINE";
  const warranty = Number.parseInt(String(formData.get("warrantyMonths") ?? ""), 10);

  const data = {
    name,
    slug: slugify(String(formData.get("slug") || name)),
    kind: kind as "MEDICINE" | "EQUIPMENT",
    categoryId,
    brand: str(formData.get("brand")),
    description: String(formData.get("description") ?? "").trim(),
    packSize: str(formData.get("packSize")),
    strength: str(formData.get("strength")),
    specs: parseSpecs(String(formData.get("specs") ?? "")) ?? Prisma.DbNull,
    warrantyMonths: Number.isFinite(warranty) && warranty > 0 ? warranty : null,
    priceMinor: price ?? 0,
    compareAtMinor: parseMoney(formData.get("compareAt")),
    requiresPrescription: formData.get("requiresPrescription") === "on",
    quoteOnly,
    published: formData.get("published") === "on",
    imageUrl: str(formData.get("imageUrl")),
  };

  try {
    const saved = productId
      ? await db.product.update({ where: { id: productId }, data })
      : await db.product.create({ data });
    revalidatePath("/", "layout");
    redirect(`/admin/products/${saved.id}?saved=1`);
  } catch (err) {
    if (typeof err === "object" && err && "digest" in err) throw err;
    redirect(`/admin/products/${productId ?? "new"}?error=slug`);
  }
}

export async function addBatch(productId: string, formData: FormData) {
  await requireAdmin();
  const quantity = Number.parseInt(String(formData.get("quantity") ?? ""), 10);
  const batchNo = String(formData.get("batchNo") ?? "").trim();
  if (!batchNo || !Number.isFinite(quantity) || quantity < 0) return;
  const expiry = String(formData.get("expiryDate") ?? "");
  await db.batch.create({
    data: {
      productId,
      batchNo,
      serialNo: str(formData.get("serialNo")),
      quantity,
      expiryDate: expiry ? new Date(expiry) : null,
    },
  });
  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/", "layout");
}

export async function deleteBatch(productId: string, batchId: string) {
  await requireAdmin();
  await db.batch.delete({ where: { id: batchId } });
  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/", "layout");
}

export async function deleteProduct(productId: string) {
  await requireAdmin();
  // Products that appear on past orders must stay in the database (for order
  // history), so they are hidden from the shop instead of deleted.
  const used = await db.orderItem.count({ where: { productId } });
  if (used > 0) {
    await db.product.update({ where: { id: productId }, data: { published: false } });
    revalidatePath("/", "layout");
    redirect(`/admin/products/${productId}?hidden=1`);
  }
  await db.product.delete({ where: { id: productId } });
  revalidatePath("/", "layout");
  redirect("/admin/products?deleted=1");
}

/* ---------- Categories ---------- */

export async function saveCategory(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const kind = formData.get("kind") === "EQUIPMENT" ? "EQUIPMENT" : "MEDICINE";
  if (!name) redirect("/admin/categories?error=empty");
  let failed = false;
  try {
    await db.category.create({ data: { name, slug: slugify(name), kind } });
  } catch {
    failed = true;
  }
  if (failed) redirect("/admin/categories?error=duplicate");
  revalidatePath("/", "layout");
  redirect("/admin/categories?saved=1");
}

export async function deleteCategory(categoryId: string) {
  await requireAdmin();
  const count = await db.product.count({ where: { categoryId } });
  if (count > 0) redirect("/admin/categories?error=used");
  await db.category.delete({ where: { id: categoryId } });
  revalidatePath("/", "layout");
  redirect("/admin/categories?deleted=1");
}

/* ---------- Delivery zones ---------- */

export async function saveZone(zoneId: string | null, formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const fee = parseMoney(formData.get("fee"));
  if (!name || fee === null) return;
  const data = {
    name,
    feeMinor: fee,
    freeOverMinor: parseMoney(formData.get("freeOver")),
    active: formData.get("active") === "on",
    sortOrder: Number.parseInt(String(formData.get("sortOrder") ?? "0"), 10) || 0,
  };
  if (zoneId) await db.deliveryZone.update({ where: { id: zoneId }, data });
  else await db.deliveryZone.create({ data });
  revalidatePath("/admin/zones");
}

export async function deleteZone(zoneId: string) {
  await requireAdmin();
  // Zones used by past orders are deactivated instead of deleted.
  const used = await db.order.count({ where: { zoneId } });
  if (used > 0) await db.deliveryZone.update({ where: { id: zoneId }, data: { active: false } });
  else await db.deliveryZone.delete({ where: { id: zoneId } });
  revalidatePath("/admin/zones");
}

/* ---------- Quotes ---------- */

export async function setQuoteStatus(quoteId: string, formData: FormData) {
  await requireAdmin();
  const status = String(formData.get("status")) as QuoteStatus;
  if (!["NEW", "CONTACTED", "CLOSED"].includes(status)) return;
  await db.quoteRequest.update({ where: { id: quoteId }, data: { status } });
  revalidatePath("/admin/quotes");
}

/* ---------- News & promos ---------- */

export async function savePost(postId: string | null, formData: FormData) {
  await requireAdmin();
  const title = String(formData.get("title") ?? "").trim();
  if (!title) redirect(`/admin/news/${postId ?? "new"}?error=1`);

  const dateOrNull = (key: string) => {
    const v = String(formData.get(key) ?? "");
    return v ? new Date(v) : null;
  };
  const endsAt = dateOrNull("endsAt");
  if (endsAt) endsAt.setUTCHours(23, 59, 59, 999); // include the whole last day
  const published = formData.get("published") === "on";

  const data = {
    kind: (formData.get("kind") === "PROMO" ? "PROMO" : "NEWS") as "PROMO" | "NEWS",
    title,
    slug: slugify(String(formData.get("slug") || title)) || `post-${Date.now()}`,
    summary: String(formData.get("summary") ?? "").trim().slice(0, 240),
    body: String(formData.get("body") ?? "").trim(),
    imageUrl: str(formData.get("imageUrl")),
    ctaLabel: str(formData.get("ctaLabel")),
    ctaUrl: safeUrl(str(formData.get("ctaUrl"))),
    published,
    showBanner: formData.get("showBanner") === "on",
    startsAt: dateOrNull("startsAt"),
    endsAt,
  };

  try {
    let saved;
    if (postId) {
      const before = await db.post.findUnique({ where: { id: postId } });
      saved = await db.post.update({
        where: { id: postId },
        // Restart the "published on" date the first time a draft goes live
        data: { ...data, ...(published && before && !before.published ? { publishedAt: new Date() } : {}) },
      });
    } else {
      saved = await db.post.create({ data });
    }
    revalidatePath("/", "layout");
    redirect(`/admin/news/${saved.id}?saved=1`);
  } catch (err) {
    if (typeof err === "object" && err && "digest" in err) throw err;
    redirect(`/admin/news/${postId ?? "new"}?error=slug`);
  }
}

export async function deletePost(postId: string) {
  await requireAdmin();
  await db.post.delete({ where: { id: postId } });
  revalidatePath("/", "layout");
  redirect("/admin/news");
}


/* ---------- Photos ---------- */

// Receives a photo already shrunk by the browser and stores it in R2.
export async function uploadImage(
  formData: FormData,
): Promise<{ url?: string; error?: string }> {
  await requireAdmin();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "No photo selected." };
  try {
    const saved = await saveProductImage(file);
    return "error" in saved ? { error: saved.error } : { url: saved.url };
  } catch (err) {
    console.error("[upload image]", err);
    return { error: "Could not save the photo. Please try again." };
  }
}
