"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { config } from "@/lib/config";
import { allow, clearLimit } from "@/lib/ratelimit";
import { dummyHash, hashPassword, passwordProblem, verifyPassword } from "@/lib/password";
import { createCustomerSession, currentCustomer, destroyCustomerSession } from "@/lib/customerAuth";
import { sendMail } from "@/lib/mail";
import { phoneTail, sendSms, smsConfigured, toGhanaMsisdn } from "@/lib/sms";
import { saveCustomerAvatar } from "@/lib/storage";

export type AccountState = {
  error?: string;
  ok?: string;
  values?: Record<string, string>;
  attempt?: number;
  step?: "code";
};

const keep = (fd: FormData, keys: string[]) =>
  Object.fromEntries(keys.map((k) => [k, String(fd.get(k) ?? "").slice(0, 500)]));

// Only same-site paths, so ?next= can't send people to another website.
function safeNext(v: FormDataEntryValue | null) {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : "/account";
}

const GH_PHONE = "Please enter a Ghana mobile number, like 024 123 4567.";

// True when another account already uses this phone number (any format).
async function phoneTaken(phone: string, exceptId?: string) {
  const other = await findByPhone(phone);
  return Boolean(other && other.id !== exceptId);
}

const registerSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name."),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  phone: z.string().trim().refine((p) => toGhanaMsisdn(p) !== null, GH_PHONE),
  password: z.string(),
});

export async function register(prev: AccountState, fd: FormData): Promise<AccountState> {
  const attempt = (prev.attempt ?? 0) + 1;
  const values = keep(fd, ["name", "email", "phone"]);
  if (!(await allow("register", 5, 60 * 60))) {
    return { error: "Too many sign-ups from this connection. Please try again later.", values, attempt };
  }
  const parsed = registerSchema.safeParse({
    name: fd.get("name"),
    email: fd.get("email"),
    phone: fd.get("phone"),
    password: fd.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message, values, attempt };
  const problem = passwordProblem(parsed.data.password);
  if (problem) return { error: `Password: ${problem}`, values, attempt };
  // One generic message whether the email or the phone is already taken, so
  // the sign-up form can't be used to check which emails or numbers exist.
  const taken: AccountState = {
    error: "We couldn't create that account. If you already have one, please sign in or reset your password.",
    values,
    attempt,
  };
  if (await phoneTaken(parsed.data.phone)) return taken;

  let customer;
  try {
    customer = await db.customer.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        passwordHash: await hashPassword(parsed.data.password),
      },
    });
  } catch {
    return taken;
  }
  await createCustomerSession(customer);
  redirect(safeNext(fd.get("next")));
}

export async function signIn(prev: AccountState, fd: FormData): Promise<AccountState> {
  const attempt = (prev.attempt ?? 0) + 1;
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const values = { email };
  const okIp = await allow("cust-login", 10, 15 * 60, { failClosed: true });
  const okEmail = email ? await allow("cust-login-email", 10, 15 * 60, { key: email, failClosed: true }) : true;
  if (!okIp || !okEmail) {
    return { error: "Too many attempts. Please wait 15 minutes, or reset your password.", values, attempt };
  }
  const c = email ? await db.customer.findUnique({ where: { email } }) : null;
  const valid = await verifyPassword(password, c?.passwordHash ?? (await dummyHash()));
  if (!c || !valid) return { error: "Incorrect email or password.", values, attempt };

  await clearLimit("cust-login-email", { key: email });
  await db.customer.update({ where: { id: c.id }, data: { lastLoginAt: new Date() } });
  await createCustomerSession(c);
  redirect(safeNext(fd.get("next")));
}

export async function signOut() {
  await destroyCustomerSession();
  redirect("/");
}

/* ---------- Forgot password ---------- */

// Step 1: the shopper gives their phone number (or email). We text a 6-digit code
// to the phone number on the account, or email it when SMS isn't set up.
// Step 2: they type the code and a new password.

const CODE_MINUTES = 15;
const MAX_CODE_TRIES = 5;

function codeHash(customerId: string, code: string) {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not set");
  return createHmac("sha256", s).update(`reset:${customerId}:${code}`).digest("hex");
}

// One account per phone number for new sign-ups; for older duplicates, the one
// used most recently wins.
async function findByPhone(phone: string) {
  const tail = phoneTail(phone);
  if (tail.length < 9) return null;
  const rows = await db.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Customer"
    WHERE right(regexp_replace(phone, '[^0-9]', '', 'g'), 9) = ${tail}
    ORDER BY "lastLoginAt" DESC NULLS LAST, "createdAt" DESC
    LIMIT 1`;
  return rows[0] ? db.customer.findUnique({ where: { id: rows[0].id } }) : null;
}

async function findForReset(who: string) {
  const v = who.trim().toLowerCase();
  if (!v) return null;
  return v.includes("@") ? db.customer.findUnique({ where: { email: v } }) : findByPhone(v);
}


export async function requestReset(prev: AccountState, fd: FormData): Promise<AccountState> {
  const attempt = (prev.attempt ?? 0) + 1;
  const who = String(fd.get("who") ?? "").trim().slice(0, 120);
  const values = { who };
  if (!who) return { error: "Enter your phone number or email.", values, attempt };
  const okIp = await allow("reset", 6, 60 * 60);
  const okWho = await allow("reset-who", 3, 60 * 60, { key: who.toLowerCase() });
  if (!okIp || !okWho) return { error: "Too many requests. Please try again in an hour.", values, attempt };

  // The same answer whether or not an account exists, so this can't be used to find customers.
  const viaSms = smsConfigured();
  const done: AccountState = {
    ok: viaSms
      ? `If an account matches, we've texted a 6-digit code to its phone number (or emailed it, if the text can't get through). It works for ${CODE_MINUTES} minutes.`
      : `If an account matches, we've emailed a 6-digit code to its email address. It works for ${CODE_MINUTES} minutes.`,
    step: "code",
    values,
    attempt,
  };
  const c = await findForReset(who);
  if (!c) return done;

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.customer.update({
    where: { id: c.id },
    data: {
      resetTokenHash: codeHash(c.id, code),
      resetExpiresAt: new Date(Date.now() + CODE_MINUTES * 60 * 1000),
      resetAttempts: 0,
    },
  });

  const sent = viaSms && (await sendSms(c.phone, `${code} is your ${config.name} password reset code. It expires in ${CODE_MINUTES} minutes. Don't share it with anyone.`));
  if (!sent) {
    await sendMail(
      c.email,
      `Your ${config.name} password reset code`,
      `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto">
        <h2>Reset your password</h2>
        <p>Use this code to choose a new password:</p>
        <p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p>
        <p style="color:#666">It works for ${CODE_MINUTES} minutes. If you didn't ask for this, you can ignore this email.</p>
      </div>`,
    );
  }
  return done;
}

export async function resetPassword(prev: AccountState, fd: FormData): Promise<AccountState> {
  const attempt = (prev.attempt ?? 0) + 1;
  const who = String(fd.get("who") ?? "").trim().slice(0, 120);
  const code = String(fd.get("code") ?? "").replace(/\D/g, "");
  const password = String(fd.get("password") ?? "");
  const values = { who };
  const base = { step: "code" as const, values, attempt };
  if (!(await allow("reset-code", 15, 15 * 60, { failClosed: true }))) {
    return { ...base, error: "Too many tries. Please wait 15 minutes." };
  }
  const problem = passwordProblem(password);
  if (problem) return { ...base, error: `Password: ${problem}` };

  const expired = { ...base, error: "That code is wrong or has expired. Check the code, or ask for a new one." };
  const c = code.length === 6 ? await findForReset(who) : null;
  if (!c || !c.resetTokenHash || !c.resetExpiresAt || c.resetExpiresAt < new Date() || c.resetAttempts >= MAX_CODE_TRIES) {
    return expired;
  }
  const a = Buffer.from(codeHash(c.id, code));
  const b = Buffer.from(c.resetTokenHash);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    await db.customer.update({ where: { id: c.id }, data: { resetAttempts: { increment: 1 } } });
    return expired;
  }
  const updated = await db.customer.update({
    where: { id: c.id },
    data: {
      passwordHash: await hashPassword(password),
      resetTokenHash: null,
      resetExpiresAt: null,
      resetAttempts: 0,
      sessionVersion: { increment: 1 }, // signs out any other device
      lastLoginAt: new Date(),
    },
  });
  await createCustomerSession(updated);
  redirect("/account?reset=1");
}

/* ---------- Account details ---------- */

const detailsSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name."),
  phone: z.string().trim().refine((p) => toGhanaMsisdn(p) !== null, GH_PHONE),
  address: z.string().trim().max(500).optional(),
  zoneId: z.string().optional(),
});

export async function saveDetails(prev: AccountState, fd: FormData): Promise<AccountState> {
  const attempt = (prev.attempt ?? 0) + 1;
  const me = await currentCustomer();
  if (!me) redirect("/account/login");
  const values = keep(fd, ["name", "phone", "address", "zoneId"]);
  const parsed = detailsSchema.safeParse({
    name: fd.get("name"),
    phone: fd.get("phone"),
    address: fd.get("address") || undefined,
    zoneId: fd.get("zoneId") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message, values, attempt };
  if (await phoneTaken(parsed.data.phone, me.id)) {
    return { error: "Another account already uses that phone number.", values, attempt };
  }
  await db.customer.update({
    where: { id: me.id },
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone,
      address: parsed.data.address ?? null,
      zoneId: parsed.data.zoneId ?? null,
    },
  });
  return { ok: "Saved.", values, attempt };
}

export async function changePassword(prev: AccountState, fd: FormData): Promise<AccountState> {
  const attempt = (prev.attempt ?? 0) + 1;
  const me = await currentCustomer();
  if (!me) redirect("/account/login");
  if (!(await allow("cust-pw", 10, 15 * 60, { failClosed: true }))) {
    return { error: "Too many attempts. Please wait a bit.", attempt };
  }
  const c = await db.customer.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await verifyPassword(String(fd.get("current") ?? ""), c.passwordHash))) {
    return { error: "Your current password is wrong.", attempt };
  }
  const next = String(fd.get("next") ?? "");
  const problem = passwordProblem(next);
  if (problem) return { error: `New password: ${problem}`, attempt };
  const updated = await db.customer.update({
    where: { id: c.id },
    data: { passwordHash: await hashPassword(next), sessionVersion: { increment: 1 } },
  });
  await createCustomerSession(updated);
  return { ok: "Password changed. Other devices have been signed out.", attempt };
}

/* ---------- Profile photo ---------- */

// Receives a photo already squared and shrunk by the browser, and saves it at once.
export async function uploadCustomerPhoto(fd: FormData): Promise<{ key?: string; error?: string }> {
  const me = await currentCustomer();
  if (!me) return { error: "Please sign in again." };
  if (!(await allow("cust-photo", 20, 60 * 60))) return { error: "Too many uploads. Please wait a bit." };
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "No photo selected." };
  try {
    const saved = await saveCustomerAvatar(file);
    if ("error" in saved) return { error: saved.error };
    await db.customer.update({ where: { id: me.id }, data: { avatarKey: saved.key } });
    revalidatePath("/account", "layout");
    return { key: saved.key };
  } catch (err) {
    console.error("[customer photo]", err);
    return { error: "Could not save the photo. Please try again." };
  }
}

export async function removeCustomerPhoto(): Promise<{ error?: string }> {
  const me = await currentCustomer();
  if (!me) return { error: "Please sign in again." };
  await db.customer.update({ where: { id: me.id }, data: { avatarKey: null } });
  revalidatePath("/account", "layout");
  return {};
}
