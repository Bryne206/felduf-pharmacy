import { describe, expect, it } from "vitest";
import { axisTicks, buildBuckets, change, fillBuckets, parsePeriod, previousRange, topSlices, type Period } from "@/lib/analytics";

const now = new Date("2026-12-24T09:30:00Z");
const iso = (d: Date) => d.toISOString().slice(0, 10);

describe("analytics periods", () => {
  it.each<[Period, number, string, string]>([
    ["7d", 7, "2026-12-18", "2026-12-25"],
    ["30d", 30, "2026-11-25", "2026-12-25"],
    ["13w", 13, "2026-09-25", "2026-12-25"],
    ["12m", 12, "2026-01-01", "2027-01-01"],
  ])("%s covers the right days with no gaps", (period, count, first, last) => {
    const b = buildBuckets(period, now);
    expect(b).toHaveLength(count);
    expect(iso(b[0].start)).toBe(first);
    expect(iso(b[count - 1].end)).toBe(last);
    for (let i = 1; i < count; i++) expect(b[i].start).toEqual(b[i - 1].end);
    expect(new Set(b.map((x) => x.full)).size).toBe(count);
  });

  it("compares with an equally long stretch that stops at the same time of day", () => {
    expect(previousRange("7d", now)).toEqual({ start: new Date("2026-12-11T00:00:00Z"), end: new Date("2026-12-17T09:30:00Z") });
    expect(previousRange("12m", now)).toEqual({ start: new Date("2025-01-01T00:00:00Z"), end: new Date("2025-12-24T09:30:00Z") });
  });

  it("keeps 29 February inside February a year earlier", () => {
    expect(iso(previousRange("12m", new Date("2028-02-29T12:00:00Z")).end)).toBe("2027-02-28");
  });

  it("falls back to 30 days for anything unknown", () => {
    expect(parsePeriod("7d")).toBe("7d");
    expect(parsePeriod("toString")).toBe("30d");
    expect(parsePeriod(undefined)).toBe("30d");
  });
});

describe("analytics sums", () => {
  it("puts each day in one bucket and keeps the total", () => {
    const rows = [
      { day: new Date("2026-12-24T00:00:00Z"), total: 500, orders: 1 },
      { day: new Date("2026-12-18T00:00:00Z"), total: 700, orders: 2 },
      { day: new Date("2026-12-17T00:00:00Z"), total: 900, orders: 3 },
    ];
    const weeks = fillBuckets(buildBuckets("13w", now), rows);
    expect(weeks.at(-1)).toMatchObject({ total: 1200, orders: 3 });
    expect(weeks.at(-2)).toMatchObject({ total: 900, orders: 3 });
  });

  it("words the change, and says nothing without earlier sales", () => {
    expect(change(150, 100)).toBe("up 50%");
    expect(change(50, 100)).toBe("down 50%");
    expect(change(100, 100)).toBe("about the same");
    expect(change(100, 0)).toBeNull();
  });

  it("makes round axis steps that reach the highest value", () => {
    expect(axisTicks(870)).toEqual([0, 500, 1000]);
    expect(axisTicks(1700)).toEqual([0, 500, 1000, 1500, 2000]);
    expect(axisTicks(0)).toEqual([0]);
  });

  it("adds the smallest together so nothing is lost", () => {
    const rows = [5, 1, 9, 3].map((total) => ({ name: `c${total}`, total }));
    expect(topSlices(rows, 3)).toEqual([{ name: "c9", total: 9 }, { name: "c5", total: 5 }, { name: "2 others", total: 4 }]);
  });
});
