import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { timingSafeEqual } from "node:crypto";
import { db } from "./db";
import {
  SESSION_COOKIE,
  SESSION_HOURS,
  signSession,
  verifySession,
} from "./session";

export type Staff = {
  id: string;
  email: string;
  name: string;
  role: "OWNER" | "STAFF";
  avatarKey?: string | null;
};

// Only used once: to prove you are the owner when creating the first account.
export function checkSetupPassword(input: string) {
  const expected = process.env.ADMIN_PASSWORD ?? "";
  if (!expected) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function createSession(user: { id: string; role: "OWNER" | "STAFF"; sessionVersion: number }) {
  const token = await signSession({ sub: user.id, v: user.sessionVersion, role: user.role });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * SESSION_HOURS,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

// The signed-in staff member, or null. Checks the database every time, so a
// deactivated account or a "sign out everywhere" takes effect immediately.
export async function currentStaff(): Promise<Staff | null> {
  const claims = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!claims) return null;
  const user = await db.user.findUnique({ where: { id: claims.sub } });
  if (!user || !user.active || user.sessionVersion !== claims.v) return null;
  return { id: user.id, email: user.email, name: user.name, role: user.role, avatarKey: user.avatarKey };
}

// Call at the top of every admin page, server action and route handler.
export async function requireAdmin(): Promise<Staff> {
  const staff = await currentStaff();
  if (!staff) redirect("/admin/login");
  return staff;
}

export async function requireOwner(): Promise<Staff> {
  const staff = await requireAdmin();
  if (staff.role !== "OWNER") redirect("/admin?error=owner-only");
  return staff;
}

export async function isAdmin() {
  return (await currentStaff()) !== null;
}
