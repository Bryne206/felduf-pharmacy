import type { Prisma } from "@prisma/client";
import { db } from "./db";
import type { Staff } from "./auth";

// Records an admin action. Never throws: logging must not block the action itself.
export async function audit(
  staff: Staff,
  action: string,
  target?: string | null,
  details?: Prisma.InputJsonValue,
) {
  try {
    await db.auditLog.create({
      data: { userId: staff.id, userEmail: staff.email, action, target: target ?? null, details },
    });
  } catch (err) {
    console.error("[audit]", err);
  }
}
