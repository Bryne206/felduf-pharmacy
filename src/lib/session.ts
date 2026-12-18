// Session token helpers. No database or Node-only imports here, so the
// middleware (which runs on the Edge) can use this file too.
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "admin_session";
export const SESSION_HOURS = 12;

export type SessionClaims = { sub: string; v: number; role: "OWNER" | "STAFF" };

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) {
    throw new Error("Set AUTH_SECRET (16+ characters, ideally 32+ random) in your environment variables.");
  }
  return new TextEncoder().encode(s);
}

export async function signSession(claims: SessionClaims) {
  return new SignJWT({ v: claims.v, role: claims.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(secret());
}

export async function verifySession(token: string | undefined): Promise<SessionClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || typeof payload.v !== "number") return null;
    const role = payload.role === "OWNER" ? "OWNER" : "STAFF";
    return { sub: payload.sub, v: payload.v, role };
  } catch {
    return null;
  }
}
