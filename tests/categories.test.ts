import { describe, expect, it } from "vitest";
import { CATEGORIES, pickCategory } from "../src/lib/categories";

const med = (name: string, oldCategory = "vitamins", description = "") =>
  pickCategory({ name, description, kind: "MEDICINE", oldCategory });

describe("pickCategory", () => {
  it("keeps the 13 categories in Felix's order", () => {
    expect(CATEGORIES).toHaveLength(13);
    expect(CATEGORIES[0].slug).toBe("pain-management");
    expect(CATEGORIES.at(-1)?.slug).toBe("medical-devices");
  });

  it("sends equipment to Medical Devices", () => {
    expect(pickCategory({ name: "Hospital bed", description: "", kind: "EQUIPMENT", oldCategory: "hospital-furniture" })).toBe("medical-devices");
  });

  it("goes by the product name first", () => {
    expect(med("Nature's Bounty Hair, Skin & Nails Gummies")).toBe("beauty-health");
    expect(med("Natures Nutrition Probiotics Women")).toBe("vitamins-supplements");
    expect(med("Blood Glucose Test Strips", "diabetes-care")).toBe("medical-devices");
    expect(med("Ibuprofen 600mg", "pain-fever")).toBe("pain-management");
    expect(med("Strepsils Lozenges", "x")).toBe("cough-cold-flu");
    expect(med("Colgate Toothpaste", "x")).toBe("oral-dental-care");
  });

  it("falls back to the old category, and keeps products already moved", () => {
    expect(med("Something", "diabetes-care")).toBe("diet-fitness");
    expect(med("Vitamin C", "first-aid")).toBe("first-aid");
  });
});
