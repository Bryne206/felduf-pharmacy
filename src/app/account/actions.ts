"use server";

import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { config } from "@/lib/config";
import { allow, clearLimit } from "@/lib/ratelimit";
import { dummyHash, hashPassword, passwordProblem, verifyPassword } from "@/lib/password";
import { createCustomerSession, currentCustomer, destroyCustomerSession } from "@/lib/customerAuth";
import { sendMail } from "@/lib/mail";

export type AccountState = { error?: string; ok?: string; values?: Record<string, string>; attempt?: number };

const keep = (fd: FormData, keys: string[]) =>
  Object.fromEntries(keys.map((k) => [k, String(fd.get(k) ?? "").slice(0, 500)]));

// Only same-site paths, so ?next= can't send people to another website.
function safeNext(v: FormDataEntryValue | null) {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : "/account";
}

const registerSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name."),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  phone: z.string().trim().min(9, "Please enter a valid phone number."),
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
    return { error: "There's already an account with that email. Try signing in instead.", values, attempt };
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

const tokenHash = (t: string) => createHash("sha256").update(t).digest("hex");

export async function requestReset(prev: AccountState, fd: FormData): Promise<AccountState> {
  const attempt = (prev.attempt ?? 0) + 1;
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  // Same answer whether or not the email exists, so this can't be used to find customers.
  const done = {
    ok: "If that email has an account, we've sent a link to reset the password. It works for 1 hour.",
    attempt,
  };
  if (!(await allow("reset", 5, 60 * 60))) return { error: "Too many requests. Please try again later.", attempt };
  const c = email ? await db.customer.findUnique({ where: { email } }) : null;
  if (!c) return done;

  const token = randomBytes(32).toString("base64url");
  await db.customer.update({
    where: { id: c.id },
    data: { resetTokenHash: tokenHash(token), resetExpiresAt: new Date(Date.now() + 60 * 60 * 1000) },
  });
  const link = `${config.siteUrl}/account/reset?token=${token}`;
  await sendMail(
    c.email,
    `Reset your ${config.name} password`,
    `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto">
      <h2>Reset your password</h2>
      <p>Someone (hopefully you) asked to reset the password for your account.</p>
      <p><a href="${link}" style="display:inline-block;padding:10px 18px;border-radius:8px;background:#1F6AD2;color:#fff;text-decoration:none;font-weight:600">Choose a new password</a></p>
      <p style="color:#666">This link works for 1 hour. If you didn't ask for this, you can ignore this email.</p>
    </div>`,
  );
  return done;
}

export async function resetPassword(prev: AccountState, fd: FormData): Promise<AccountState> {
  const attempt = (prev.attempt ?? 0) + 1;
  const token = String(fd.get("token") ?? "");
  const password = String(fd.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: `Password: ${problem}`, attempt };
  const c = token
    ? await db.customer.findFirst({ where: { resetTokenHash: tokenHash(token), resetExpiresAt: { gt: new Date() } } })
    : null;
  if (!c) return { error: "This reset link has expired or was already used. Please ask for a new one.", attempt };
  const updated = await db.customer.update({
    where: { id: c.id },
    data: {
      passwordHash: await hashPassword(password),
      resetTokenHash: null,
      resetExpiresAt: null,
      sessionVersion: { increment: 1 }, // signs out any other device
    },
  });
  await createCustomerSession(updated);
  redirect("/account?reset=1");
}

/* ---------- Account details ---------- */

const detailsSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name."),
  phone: z.string().trim().min(9, "Please enter a valid phone number."),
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
