import { headers } from "next/headers";
import { db } from "./db";

export async function clientIp() {
  const h = await headers();
  // On Vercel these headers are set by the platform, not the visitor.
  return (
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

type Options = {
  // Extra part of the key, e.g. an email address, to limit per account too.
  key?: string;
  // true: if the database check fails, refuse (use for logins).
  // false (default): let the request through, so customers are never locked out by an outage.
  failClosed?: boolean;
};

async function keyFor(name: string, extra?: string) {
  return extra ? `${name}:${extra.toLowerCase()}` : `${name}:${await clientIp()}`;
}

// Counts one attempt and returns true while the caller is under the limit.
// A single SQL statement, so two requests at the same moment can't both slip through.
// Example: allow("login", 8, 900) = at most 8 tries per 15 minutes per visitor.
export async function allow(name: string, limit: number, windowSeconds: number, opts: Options = {}) {
  try {
    const key = await keyFor(name, opts.key);
    const rows = await db.$queryRaw<{ count: number }[]>`
      INSERT INTO "RateLimit" ("key", "count", "resetAt")
      VALUES (${key}, 1, NOW() + make_interval(secs => ${windowSeconds}))
      ON CONFLICT ("key") DO UPDATE SET
        "count"   = CASE WHEN "RateLimit"."resetAt" <= NOW() THEN 1 ELSE "RateLimit"."count" + 1 END,
        "resetAt" = CASE WHEN "RateLimit"."resetAt" <= NOW() THEN EXCLUDED."resetAt" ELSE "RateLimit"."resetAt" END
      RETURNING "count"`;
    return Number(rows[0]?.count ?? 0) <= limit;
  } catch (err) {
    console.error("[ratelimit]", err);
    return !opts.failClosed;
  }
}

// Seconds left on a lockout (0 when not locked). Locked once `limit` tries are used up.
export async function lockedSeconds(name: string, limit: number, opts: Options = {}) {
  try {
    const key = await keyFor(name, opts.key);
    const row = await db.rateLimit.findUnique({ where: { key } });
    if (!row || row.count < limit) return 0;
    const left = Math.ceil((row.resetAt.getTime() - Date.now()) / 1000);
    return left > 0 ? left : 0;
  } catch {
    return 0;
  }
}

// Forget a visitor's tries, for example after a correct password.
export async function clearLimit(name: string, opts: Options = {}) {
  try {
    const key = await keyFor(name, opts.key);
    await db.rateLimit.deleteMany({ where: { key } });
  } catch {
    /* nothing to clear */
  }
}
