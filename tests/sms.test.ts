import { describe, expect, it } from "vitest";
import { phoneTail, toGhanaMsisdn } from "@/lib/sms";

describe("Ghana phone numbers", () => {
  it("normalises the usual ways people type a number", () => {
    expect(toGhanaMsisdn("024 123 4567")).toBe("233241234567");
    expect(toGhanaMsisdn("+233 24 123 4567")).toBe("233241234567");
    expect(toGhanaMsisdn("233241234567")).toBe("233241234567");
    expect(toGhanaMsisdn("241234567")).toBe("233241234567");
  });
  it("rejects numbers that aren't Ghana mobiles", () => {
    expect(toGhanaMsisdn("12345")).toBeNull();
    expect(toGhanaMsisdn("+44 7700 900123")).toBeNull();
  });
  it("compares on the last 9 digits", () => {
    expect(phoneTail("024-123-4567")).toBe(phoneTail("+233241234567"));
  });
});
