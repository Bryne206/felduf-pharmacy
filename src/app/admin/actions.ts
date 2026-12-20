"use server";

import { redirect } from "next/navigation";
import { revalidatePath, revalidateTag } from "next/cache";
import { Prisma, type OrderStatus, type QuoteStatus } from "@prisma/client";
import { db } from "@/lib/db";
import {
  checkSetupPassword,
  createSession,
  destroySession,
  requireAdmin,
  requireOwner,
} from "@/lib/auth";
import { audit } from "@/lib/audit";
import { dummyHash, hashPassword, passwordProblem, verifyPassword } from "@/lib/password";
import { cancelOrder, markPaid } from "@/lib/orders";
import { paystackConfigured, verifyTransaction } from "@/lib/paystack";
import { parseMoney } from "@/lib/money";
import { sendOrderEmail } from "@/lib/mail";
import { safeUrl } from "@/lib/posts";
import { STAFF_AVATAR_KEY, saveProductImage, saveStaffAvatar } from "@/lib/storage";
import { allow, clearLimit } from "@/lib/ratelimit";
import { safeImageUrl } from "@/lib/site";
import { wipe, type WipeScope } from "@/lib/wipe";

/* ---------- Auth ---------- */

const LOGIN_LIMIT = 8; // tries per 15 minutes, per visitor and per email

export async function login(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  // Limits per visitor and per account, so passwords can't be guessed endlessly.
  const okIp = await allow("login", LOGIN_LIMIT, 15 * 60, { failClosed: true });
  const okEmail = email
    ? await allow("login-email", LOGIN_LIMIT, 15 * 60, { key: email, failClosed: true })
    : true;
  if (!okIp || !okEmail) redirect("/admin/login?error=locked");

  const user = email ? await db.user.findUnique({ where: { email } }) : null;
  // Always run one hash check, so a wrong email takes as long as a wrong password.
  const valid = await verifyPassword(password, user?.passwordHash ?? (await dummyHash()));
  if (!user || !user.active || !valid) redirect("/admin/login?error=1");

  await clearLimit("login");
  await clearLimit("login-email", { key: email });
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession(user);
  await audit({ id: user.id, email: user.email, name: user.name, role: user.role }, "auth.login");
  redirect("/admin");
}

// First run only: while there are no staff accounts, the owner creates one by
// entering the old shared ADMIN_PASSWORD from the environment variables.
export async function setupOwner(formData: FormData) {
  if (!(await allow("setup", 5, 15 * 60, { failClosed: true }))) redirect("/admin/login?error=locked");
  if ((await db.user.count()) > 0) redirect("/admin/login");

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const setup = String(formData.get("setupPassword") ?? "");
  if (!checkSetupPassword(setup)) redirect("/admin/login?error=setup");
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) redirect("/admin/login?error=details");
  if (passwordProblem(password)) redirect("/admin/login?error=weak");

  const user = await db.user.create({
    data: { name, email, role: "OWNER", passwordHash: await hashPassword(password) },
  });
  await clearLimit("setup");
  await createSession(user);
  await audit({ id: user.id, email: user.email, name: user.name, role: user.role }, "staff.setup-owner");
  redirect("/admin?welcome=1");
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

/* ---------- Staff accounts ---------- */

export async function changeOwnPassword(formData: FormData) {
  const staff = await requireAdmin();
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const user = await db.user.findUniqueOrThrow({ where: { id: staff.id } });
  if (!(await verifyPassword(current, user.passwordHash))) redirect("/admin/account?error=current");
  if (passwordProblem(next)) redirect("/admin/account?error=weak");
  // New password signs out every other device; this one gets a fresh session.
  const updated = await db.user.update({
    where: { id: staff.id },
    data: { passwordHash: await hashPassword(next), sessionVersion: { increment: 1 } },
  });
  await createSession(updated);
  await audit(staff, "staff.change-password", staff.email);
  redirect("/admin/account?saved=1");
}

export async function signOutEverywhere() {
  const staff = await requireAdmin();
  await db.user.update({ where: { id: staff.id }, data: { sessionVersion: { increment: 1 } } });
  await audit(staff, "staff.sign-out-everywhere", staff.email);
  await destroySession();
  redirect("/admin/login");
}

export async function createStaff(formData: FormData) {
  const owner = await requireOwner();
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const role = formData.get("role") === "OWNER" ? "OWNER" : "STAFF";
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) redirect("/admin/staff?error=details");
  if (passwordProblem(password)) redirect("/admin/staff?error=weak");
  let failed = false;
  try {
    await db.user.create({ data: { name, email, role, passwordHash: await hashPassword(password) } });
  } catch {
    failed = true;
  }
  if (failed) redirect("/admin/staff?error=duplicate");
  await audit(owner, "staff.create", email, { role });
  redirect("/admin/staff?saved=1");
}

export async function updateStaff(userId: string, formData: FormData) {
  const owner = await requireOwner();
  const role = formData.get("role") === "OWNER" ? "OWNER" : "STAFF";
  const active = formData.get("active") === "on";
  const newPassword = String(formData.get("password") ?? "");
  if (userId === owner.id && (!active || role !== "OWNER")) {
    redirect("/admin/staff?error=self");
  }
  if (newPassword && passwordProblem(newPassword)) redirect("/admin/staff?error=weak");
  const before = await db.user.findUniqueOrThrow({ where: { id: userId } });
  const signOut = !active || role !== before.role || Boolean(newPassword);
  await db.user.update({
    where: { id: userId },
    data: {
      role,
      active,
      ...(newPassword ? { passwordHash: await hashPassword(newPassword) } : {}),
      ...(signOut ? { sessionVersion: { increment: 1 } } : {}),
    },
  });
  await audit(owner, "staff.update", before.email, {
    role,
    active,
    passwordReset: Boolean(newPassword),
  });
  redirect("/admin/staff?saved=1");
}

/* ---------- Staff profiles ---------- */

// Receives a profile photo already shrunk and squared by the browser.
export async function uploadAvatar(formData: FormData): Promise<{ key?: string; error?: string }> {
  await requireAdmin();
  if (!(await allow("avatar-upload", 30, 60 * 60))) return { error: "Too many uploads. Please wait a bit." };
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "No photo selected." };
  try {
    const saved = await saveStaffAvatar(file);
    return "error" in saved ? { error: saved.error } : { key: saved.key };
  } catch (err) {
    console.error("[upload avatar]", err);
    return { error: "Could not save the photo. Please try again." };
  }
}

const clip = (v: FormDataEntryValue | null, max: number) => {
  const s = String(v ?? "").trim().slice(0, max);
  return s || null;
};

// Everyone edits their own profile; the owner can also edit anyone's.
export async function saveProfile(userId: string, formData: FormData) {
  const me = await requireAdmin();
  const self = userId === me.id;
  if (!self && me.role !== "OWNER") redirect("/admin?error=owner-only");
  const back = self ? "/admin/account" : `/admin/staff/${userId}`;

  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  if (name.length < 2) redirect(`${back}?error=name`);
  const rawKey = String(formData.get("avatarKey") ?? "");
  const avatarKey = STAFF_AVATAR_KEY.test(rawKey) ? rawKey : null;

  const before = await db.user.findUniqueOrThrow({ where: { id: userId } });
  await db.user.update({
    where: { id: userId },
    data: {
      name,
      avatarKey,
      jobTitle: clip(formData.get("jobTitle"), 60),
      phone: clip(formData.get("phone"), 30),
      bio: clip(formData.get("bio"), 500),
    },
  });
  await audit(me, "staff.profile", before.email, { photo: avatarKey !== before.avatarKey ? "changed" : "same" });
  revalidatePath("/admin", "layout");
  redirect(`${back}?profile=1`);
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
  const staff = await requireAdmin();
  const status = String(formData.get("status")) as OrderStatus;
  if (!STATUSES.includes(status)) return;

  const before = await db.order.findUnique({ where: { id: orderId }, select: { reference: true, status: true, paymentStatus: true, paymentMethod: true } });
  if (!before) return;
  await audit(staff, "order.status", before.reference, { from: before.status, to: status });

  // Paystack and bank orders only move past "Awaiting payment" once the
  // payment is confirmed. Pay-on-delivery orders are paid at the door.
  const paidStatuses: OrderStatus[] = ["PAID", "PROCESSING", "OUT_FOR_DELIVERY", "DELIVERED"];
  if (before.paymentStatus !== "PAID" && before.paymentMethod !== "PAY_ON_DELIVERY" && paidStatuses.includes(status)) {
    redirect(`/admin/orders/${orderId}?error=unpaid`);
  }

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

// Bank transfers: staff confirm they have seen the money.
// Paystack: we ask Paystack, and only mark it paid if Paystack says it was.
export async function confirmPayment(orderId: string) {
  const staff = await requireAdmin();
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return;
  if (order.paymentMethod === "PAYSTACK") {
    const tx = paystackConfigured() ? await verifyTransaction(order.reference).catch(() => null) : null;
    if (tx?.status !== "success") {
      redirect(`/admin/orders/${orderId}?error=not-paid`);
    }
    await markPaid(order.reference, tx.amount, tx.currency);
  } else {
    await markPaid(order.reference);
  }
  await audit(staff, "order.mark-paid", order.reference, { method: order.paymentMethod, totalMinor: order.totalMinor });
  revalidatePath("/admin", "layout");
}

// Paystack orders: make our record match Paystack. If Paystack has no
// successful payment for an order we show as paid (for example it was marked
// paid by hand before this check existed), it goes back to unpaid.
export async function recheckPaystack(orderId: string) {
  const staff = await requireAdmin();
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order || order.paymentMethod !== "PAYSTACK" || !paystackConfigured()) return;
  const tx = await verifyTransaction(order.reference).catch(() => null);
  if (!tx) redirect(`/admin/orders/${orderId}?error=paystack-unreachable`);
  if (tx.status === "success") {
    await markPaid(order.reference, tx.amount, tx.currency);
    redirect(`/admin/orders/${orderId}?checked=paid`);
  }
  if (order.paymentStatus === "PAID") {
    await db.order.update({ where: { id: orderId }, data: { paymentStatus: "UNPAID", paidAt: null } });
    await audit(staff, "order.payment-reverted", order.reference, { paystackStatus: tx.status });
  }
  revalidatePath("/admin", "layout");
  redirect(`/admin/orders/${orderId}?checked=${encodeURIComponent(tx.status)}`);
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
  const staff = await requireAdmin();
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
    await audit(staff, productId ? "product.update" : "product.create", saved.id, {
      name: saved.name,
      priceMinor: saved.priceMinor,
      published: saved.published,
    });
    revalidateTag("categories");
    revalidatePath("/", "layout");
    redirect(`/admin/products/${saved.id}?saved=1`);
  } catch (err) {
    if (typeof err === "object" && err && "digest" in err) throw err;
    redirect(`/admin/products/${productId ?? "new"}?error=slug`);
  }
}

export async function addBatch(productId: string, formData: FormData) {
  const staff = await requireAdmin();
  const quantity = Number.parseInt(String(formData.get("quantity") ?? ""), 10);
  const batchNo = String(formData.get("batchNo") ?? "").trim();
  if (!batchNo || !Number.isFinite(quantity) || quantity < 0) return;
  const expiry = String(formData.get("expiryDate") ?? "");
  await audit(staff, "batch.add", productId, { batchNo, quantity, expiry: expiry || null });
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
  const staff = await requireAdmin();
  const batch = await db.batch.delete({ where: { id: batchId } });
  await audit(staff, "batch.delete", productId, { batchNo: batch.batchNo, quantity: batch.quantity });
  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/", "layout");
}

export async function deleteProduct(productId: string) {
  const staff = await requireAdmin();
  // Products that appear on past orders must stay in the database (for order
  // history), so they are hidden from the shop instead of deleted.
  const used = await db.orderItem.count({ where: { productId } });
  const doomed = await db.product.findUnique({ where: { id: productId }, select: { name: true } });
  await audit(staff, used > 0 ? "product.hide" : "product.delete", productId, { name: doomed?.name ?? null });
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

// Adds a category (categoryId null) or changes one: name, type and picture.
// Renaming changes the web address too, so old shared links fall back to the whole shop.
export async function saveCategory(categoryId: string | null, formData: FormData) {
  const staff = await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const kind = formData.get("kind") === "EQUIPMENT" ? "EQUIPMENT" : "MEDICINE";
  const imageUrl = safeImageUrl(String(formData.get("imageUrl") ?? "")) || null;
  if (!name) redirect(`/admin/categories?error=empty${categoryId ? `&edit=${categoryId}` : ""}`);
  let failed = false;
  try {
    if (categoryId) {
      await db.category.update({ where: { id: categoryId }, data: { name, slug: slugify(name), kind, imageUrl } });
      await audit(staff, "category.update", name);
    } else {
      const last = await db.category.aggregate({ _max: { sortOrder: true } });
      await db.category.create({
        data: { name, slug: slugify(name), kind, imageUrl, sortOrder: (last._max.sortOrder ?? -1) + 1 },
      });
      await audit(staff, "category.create", name);
    }
  } catch {
    failed = true;
  }
  if (failed) redirect(`/admin/categories?error=duplicate${categoryId ? `&edit=${categoryId}` : ""}`);
  revalidateTag("categories");
  revalidatePath("/", "layout");
  redirect(`/admin/categories?saved=${categoryId ? "edit" : "new"}`);
}

// Moves a category one place earlier (-1) or later (1) in the shop's order.
export async function moveCategory(categoryId: string, dir: -1 | 1) {
  await requireAdmin();
  const all = await db.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true } });
  const i = all.findIndex((c) => c.id === categoryId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= all.length) redirect("/admin/categories");
  [all[i], all[j]] = [all[j], all[i]];
  await db.$transaction(all.map((c, n) => db.category.update({ where: { id: c.id }, data: { sortOrder: n } })));
  revalidateTag("categories");
  revalidatePath("/", "layout");
  redirect("/admin/categories");
}

export async function deleteCategory(categoryId: string) {
  const staff = await requireAdmin();
  const count = await db.product.count({ where: { categoryId } });
  if (count > 0) redirect("/admin/categories?error=used");
  const cat = await db.category.delete({ where: { id: categoryId } });
  await audit(staff, "category.delete", cat.name);
  revalidateTag("categories");
  revalidatePath("/", "layout");
  redirect("/admin/categories?deleted=1");
}

/* ---------- Delivery zones ---------- */

export async function saveZone(zoneId: string | null, formData: FormData) {
  const staff = await requireAdmin();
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
  await audit(staff, zoneId ? "zone.update" : "zone.create", name, { feeMinor: data.feeMinor, active: data.active });
  revalidatePath("/admin/zones");
  // Close the edit row once saved.
  redirect("/admin/zones");
}

export async function deleteZone(zoneId: string) {
  const staff = await requireAdmin();
  // Zones used by past orders are deactivated instead of deleted.
  const used = await db.order.count({ where: { zoneId } });
  const z = await db.deliveryZone.findUnique({ where: { id: zoneId }, select: { name: true } });
  await audit(staff, used > 0 ? "zone.deactivate" : "zone.delete", zoneId, { name: z?.name ?? null });
  if (used > 0) await db.deliveryZone.update({ where: { id: zoneId }, data: { active: false } });
  else await db.deliveryZone.delete({ where: { id: zoneId } });
  revalidatePath("/admin/zones");
}

/* ---------- Quotes ---------- */

export async function setQuoteStatus(quoteId: string, formData: FormData) {
  const staff = await requireAdmin();
  const status = String(formData.get("status")) as QuoteStatus;
  if (!["NEW", "CONTACTED", "CLOSED"].includes(status)) return;
  const q = await db.quoteRequest.update({ where: { id: quoteId }, data: { status } });
  await audit(staff, "quote.status", quoteId, { status, name: q.name });
  revalidatePath("/admin/quotes");
}

/* ---------- News & promos ---------- */

export async function savePost(postId: string | null, formData: FormData) {
  const staff = await requireAdmin();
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
    await audit(staff, postId ? "post.update" : "post.create", saved.id, { title: saved.title, published });
    revalidateTag("posts");
    revalidatePath("/", "layout");
    redirect(`/admin/news/${saved.id}?saved=1`);
  } catch (err) {
    if (typeof err === "object" && err && "digest" in err) throw err;
    redirect(`/admin/news/${postId ?? "new"}?error=slug`);
  }
}

export async function deletePost(postId: string) {
  const staff = await requireAdmin();
  const post = await db.post.delete({ where: { id: postId } });
  await audit(staff, "post.delete", post.title);
  revalidateTag("posts");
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
    // Staff-only screen: say why, without exposing any keys.
    const e = err as { name?: string; message?: string; Code?: string };
    if (e?.message?.startsWith("Missing R2 environment variables")) {
      return { error: `Could not save the photo: ${e.message} on this deployment.` };
    }
    const code = e?.Code ?? e?.name;
    if (code && /AccessDenied|InvalidAccessKeyId|SignatureDoesNotMatch|NoSuchBucket|Unauthorized/i.test(code)) {
      return { error: `Could not save the photo: storage refused it (${code}). Check the R2 keys and bucket name.` };
    }
    return { error: "Could not save the photo. Please try again." };
  }
}


/* ---------- About us ---------- */

export async function saveAbout(formData: FormData) {
  const staff = await requireAdmin();
  const title = String(formData.get("title") ?? "").trim().slice(0, 120);
  const summary = String(formData.get("summary") ?? "").trim().slice(0, 400);
  if (!title || !summary) redirect("/admin/about?error=1");
  const value = {
    title,
    summary,
    body: String(formData.get("body") ?? "").trim().slice(0, 6000),
    imageUrl: safeImageUrl(String(formData.get("imageUrl") ?? "")),
    showOnHome: formData.get("showOnHome") === "on",
  };
  await db.siteContent.upsert({ where: { key: "about" }, create: { key: "about", value }, update: { value } });
  await audit(staff, "site.about", null, { title });
  revalidateTag("site");
  revalidatePath("/", "layout");
  redirect("/admin/about?saved=1");
}

/* ---------- Data ---------- */

export async function wipeData(formData: FormData) {
  const owner = await requireOwner();
  if (String(formData.get("confirm") ?? "").trim() !== "DELETE") redirect("/admin/data?error=confirm");
  const orders = String(formData.get("orders") ?? "none");
  const scopes: WipeScope[] = [];
  if (orders === "all") scopes.push("orders");
  if (orders === "unpaid") scopes.push("unpaid-orders");
  if (formData.get("quotes") === "on") scopes.push("quotes");
  if (!scopes.length) redirect("/admin/data?error=nothing");
  const result = await wipe(scopes);
  await audit(owner, "data.wipe", null, { scopes, ...result });
  revalidatePath("/", "layout");
  redirect(`/admin/data?wiped=1&o=${result.orders}&q=${result.quotes}`);
}
