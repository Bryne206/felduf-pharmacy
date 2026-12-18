import { headers } from "next/headers";
import { db } from "./db";

export async function clientIp() {
  const h = await headers();
  return (
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

// Returns true while the caller is under the limit, false once they are over it.
// Example: allow("login", 8, 900) = at most 8 tries per 15 minutes per visitor.
// If the database check itself fails, we let the request through rather than
// locking real customers out.
export async function allow(name: string, limit: number, windowSeconds: number) {
  try {
    const key = `${name}:${await clientIp()}`;
    const now = new Date();
    const row = await db.rateLimit.findUnique({ where: { key } });

    if (!row || row.resetAt <= now) {
      const resetAt = new Date(now.getTime() + windowSeconds * 1000);
      await db.rateLimit.upsert({
        where: { key },
        create: { key, count: 1, resetAt },
        update: { count: 1, resetAt },
      });
      return true;
    }
    const updated = await db.rateLimit.update({
      where: { key },
      data: { count: { increment: 1 } },
    });
    return updated.count <= limit;
  } catch (err) {
    console.error("[ratelimit]", err);
    return true;
  }
}

// Seconds left on a lockout (0 when not locked). Locked once `limit` tries are used up.
export async function lockedSeconds(name: string, limit: number) {
  try {
    const key = `${name}:${await clientIp()}`;
    const row = await db.rateLimit.findUnique({ where: { key } });
    if (!row || row.count < limit) return 0;
    const left = Math.ceil((row.resetAt.getTime() - Date.now()) / 1000);
    return left > 0 ? left : 0;
  } catch {
    return 0;
  }
}

// Forget a visitor's tries, for example after a correct password.
export async function clearLimit(name: string) {
  try {
    const key = `${name}:${await clientIp()}`;
    await db.rateLimit.deleteMany({ where: { key } });
  } catch {
    /* nothing to clear */
  }
}
