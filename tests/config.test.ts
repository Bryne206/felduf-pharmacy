import { describe, expect, it } from "vitest";
import { displayPhone } from "@/lib/config";

describe("displayPhone", () => {
  it("formats a full Ghana number", () => {
    expect(displayPhone("0593827862", "233241234567")).toBe("+233 59 382 7862");
    expect(displayPhone("+233 59 382 7862", "233241234567")).toBe("+233 59 382 7862");
  });
  it("shows the WhatsApp number when the phone is missing a digit or empty", () => {
    expect(displayPhone("+233 59 382 782", "233593827862")).toBe("+233 59 382 7862");
    expect(displayPhone("", "233593827862")).toBe("+233 59 382 7862");
    expect(displayPhone(undefined, "233593827862")).toBe("+233 59 382 7862");
  });
});
