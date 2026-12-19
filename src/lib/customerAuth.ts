import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { db } from "./db";

// Shopper sessions. Kept apart from staff sessions (own cookie and audience),
// so a customer login can never open the admin area.
const COOKIE = "customer_session";
const DAYS = 30;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error("Set AUTH_SECRET in your environment variables.");
  return new TextEncoder().encode(s);
}

export type CustomerUser = {
  id: string;
  email: string;
  name: string;
  phone: string;
  address: string | null;
  zoneId: string | null;
  avatarKey: string | null;
};

export async function createCustomerSession(c: { id: string; sessionVersion: number }) {
  const token = await new SignJWT({ v: c.sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(c.id)
    .setAudience("customer")
    .setIssuedAt()
    .setExpirationTime(`${DAYS}d`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * DAYS,
  });
}

export async function destroyCustomerSession() {
  (await cookies()).delete(COOKIE);
}

export async function currentCustomer(): Promise<CustomerUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"], audience: "customer" });
    if (typeof payload.sub !== "string") return null;
    const c = await db.customer.findUnique({ where: { id: payload.sub } });
    if (!c || c.sessionVersion !== payload.v) return null;
    return { id: c.id, email: c.email, name: c.name, phone: c.phone, address: c.address, zoneId: c.zoneId, avatarKey: c.avatarKey };
  } catch {
    return null;
  }
}

// For pages that need a signed-in shopper: sends everyone else to sign in,
// then back to the page they wanted.
export async function requireCustomer(next: string): Promise<CustomerUser> {
  const me = await currentCustomer();
  if (!me) redirect(`/account/login?next=${encodeURIComponent(next)}`);
  return me;
}
