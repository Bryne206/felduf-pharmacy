import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// Proves this browser placed (or verified with a phone number) an order, so the
// order page can show the delivery address and email only to the right person.
type CookieJar = {
  set: (name: string, value: string, opts: Record<string, unknown>) => unknown;
};

const PREFIX = "oa_";
const DAYS = 60;

function sign(reference: string) {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not set");
  return createHmac("sha256", s).update(`order:${reference}`).digest("base64url");
}

export function grantOrderAccess(jar: CookieJar, reference: string) {
  jar.set(`${PREFIX}${reference}`, sign(reference), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/order",
    maxAge: 60 * 60 * 24 * DAYS,
  });
}

export async function grantOrderAccessNow(reference: string) {
  grantOrderAccess(await cookies(), reference);
}

export async function hasOrderAccess(reference: string) {
  const value = (await cookies()).get(`${PREFIX}${reference}`)?.value;
  if (!value) return false;
  const a = Buffer.from(value);
  const b = Buffer.from(sign(reference));
  return a.length === b.length && timingSafeEqual(a, b);
}
