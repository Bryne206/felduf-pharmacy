// Session token helpers. No database or Node-only imports here, so the
// middleware (which runs on the Edge) can use this file too.
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "admin_session";
// Staff are signed out after this long without touching the admin...
export const IDLE_SECONDS = 5 * 60;
// ...or this long after closing it. Not zero, because the browser can't tell us
// whether a page is being closed or only reloaded; a reload is back well before this.
export const LEAVE_SECONDS = 30;
// Even someone who never stops working signs in again after this long.
export const SESSION_HOURS = 12;

// `start` is when the password was entered (seconds). It survives renewals.
export type SessionClaims = { sub: string; v: number; role: "OWNER" | "STAFF"; start: number };

// No maxAge: the browser also forgets the cookie when it is fully closed.
export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) {
    throw new Error("Set AUTH_SECRET (16+ characters, ideally 32+ random) in your environment variables.");
  }
  return new TextEncoder().encode(s);
}

export async function signSession(claims: SessionClaims, seconds = IDLE_SECONDS) {
  const now = Math.floor(Date.now() / 1000);
  const expires = Math.min(now + seconds, claims.start + SESSION_HOURS * 60 * 60);
  return new SignJWT({ v: claims.v, role: claims.role, start: claims.start })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(expires)
    .sign(secret());
}

export async function verifySession(token: string | undefined): Promise<SessionClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || typeof payload.v !== "number" || typeof payload.start !== "number") return null;
    const role = payload.role === "OWNER" ? "OWNER" : "STAFF";
    return { sub: payload.sub, v: payload.v, role, start: payload.start };
  } catch {
    return null;
  }
}
