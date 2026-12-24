import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IDLE_SECONDS, LEAVE_SECONDS, SESSION_HOURS, signSession, verifySession } from "@/lib/session";

const T0 = new Date("2026-12-24T10:00:00Z");
const claims = { sub: "u1", v: 0, role: "STAFF" as const, start: T0.getTime() / 1000 };
const after = (seconds: number) => vi.setSystemTime(T0.getTime() + seconds * 1000);

describe("admin session", () => {
  beforeEach(() => {
    vi.stubEnv("AUTH_SECRET", "test-secret-test-secret-test-secret");
    vi.useFakeTimers({ now: T0, toFake: ["Date"] });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("ends after the idle time", async () => {
    const token = await signSession(claims);
    after(IDLE_SECONDS - 1);
    expect(await verifySession(token)).toEqual(claims);
    after(IDLE_SECONDS + 1);
    expect(await verifySession(token)).toBeNull();
  });

  it("ends soon after the admin is closed", async () => {
    const token = await signSession(claims, LEAVE_SECONDS);
    after(LEAVE_SECONDS + 1);
    expect(await verifySession(token)).toBeNull();
  });

  it("can't be renewed past the daily limit", async () => {
    after(SESSION_HOURS * 3600 - 10);
    const token = await signSession(claims);
    expect(await verifySession(token)).not.toBeNull();
    after(SESSION_HOURS * 3600 + 1);
    expect(await verifySession(token)).toBeNull();
  });
});
