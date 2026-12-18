import { describe, expect, it } from "vitest";
import { stockOf, earliestExpiry } from "@/lib/stock";
import { deliveryFee } from "@/lib/orders";
import { safeUrl } from "@/lib/posts";
import { parseMoney } from "@/lib/money";
import { hashPassword, verifyPassword, passwordProblem } from "@/lib/password";

const days = (n: number) => new Date(Date.now() + n * 86_400_000);

describe("stock", () => {
  it("ignores expired batches", () => {
    expect(stockOf([{ quantity: 5, expiryDate: days(-1) }, { quantity: 3, expiryDate: days(10) }, { quantity: 2, expiryDate: null }])).toBe(5);
  });
  it("finds the earliest live expiry", () => {
    const soon = days(5);
    expect(earliestExpiry([{ quantity: 1, expiryDate: days(30) }, { quantity: 1, expiryDate: soon }, { quantity: 0, expiryDate: days(1) }])).toEqual(soon);
  });
});

describe("deliveryFee", () => {
  it("is free over the threshold", () => {
    expect(deliveryFee({ feeMinor: 1500, freeOverMinor: 20000 }, 20000)).toBe(0);
    expect(deliveryFee({ feeMinor: 1500, freeOverMinor: 20000 }, 19999)).toBe(1500);
    expect(deliveryFee({ feeMinor: 1500, freeOverMinor: null }, 999999)).toBe(1500);
  });
});

describe("safeUrl", () => {
  it("allows internal paths and http(s) only", () => {
    expect(safeUrl("/shop")).toBe("/shop");
    expect(safeUrl("https://wa.me/1")).toBe("https://wa.me/1");
    expect(safeUrl("//evil.com")).toBeNull();
    expect(safeUrl("javascript:alert(1)")).toBeNull();
  });
});

describe("parseMoney", () => {
  it("converts cedis to pesewas", () => {
    expect(parseMoney("12.50")).toBe(1250);
    expect(parseMoney("GH₵ 1,234.5")).toBe(123450);
    expect(parseMoney("")).toBeNull();
  });
});

describe("passwords", () => {
  it("hashes and verifies", async () => {
    const h = await hashPassword("correct horse battery");
    expect(h.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("correct horse battery", h)).toBe(true);
    expect(await verifyPassword("wrong password!", h)).toBe(false);
    expect(await verifyPassword("x", "garbage")).toBe(false);
  });
  it("rejects short passwords", () => {
    expect(passwordProblem("short")).not.toBeNull();
    expect(passwordProblem("long enough pw")).toBeNull();
  });
});
