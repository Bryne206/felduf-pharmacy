// Date ranges and sums for the admin Analytics page. Nothing here touches the
// database, so it can be tested on its own. Ghana is on UTC all year, so days,
// weeks and months are cut in UTC.

export const PERIODS = {
  "7d": { label: "Last 7 days", before: "the 7 days before", unit: "day" },
  "30d": { label: "Last 30 days", before: "the 30 days before", unit: "day" },
  "13w": { label: "Last 13 weeks", before: "the 13 weeks before", unit: "week" },
  "12m": { label: "Last 12 months", before: "the same time a year earlier", unit: "month" },
} as const;
export type Period = keyof typeof PERIODS;

export type DayRow = { day: Date; total: number; orders: number };
export type Bucket = { start: Date; end: Date; short: string; full: string };
export type SalesPoint = { short: string; full: string; total: number; orders: number };

const DAY = 86_400_000;
const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });

export function parsePeriod(value: string | undefined): Period {
  return value && Object.hasOwn(PERIODS, value) ? (value as Period) : "30d";
}

// One bucket per bar on the chart, oldest first. The last one includes today.
export function buildBuckets(period: Period, now: Date): Bucket[] {
  if (period === "12m") {
    return Array.from({ length: 12 }, (_, i) => {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1));
      const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 10 + i, 1));
      return { start, end, short: fmt(start, { month: "short" }), full: fmt(start, { month: "long", year: "numeric" }) };
    });
  }
  const tomorrow = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  const [count, days] = period === "13w" ? [13, 7] : [period === "7d" ? 7 : 30, 1];
  return Array.from({ length: count }, (_, i) => {
    const start = new Date(tomorrow - (count - i) * days * DAY);
    const end = new Date(start.getTime() + days * DAY);
    const short = fmt(start, { day: "numeric", month: "short" });
    const full =
      days === 1
        ? fmt(start, { weekday: "short", day: "numeric", month: "short" })
        : `${short} to ${fmt(new Date(end.getTime() - DAY), { day: "numeric", month: "short" })}`;
    return { start, end, short, full };
  });
}

// The stretch to compare with. It stops at the same point in time as the
// current one, so half a day today is never compared with a full day.
export function previousRange(period: Period, now: Date): { start: Date; end: Date } {
  const first = buildBuckets(period, now)[0].start;
  if (period === "12m") {
    const year = first.getUTCFullYear() - 1;
    const end = new Date(now);
    end.setUTCFullYear(now.getUTCFullYear() - 1);
    // 29 February has no match a year earlier and would roll into March.
    if (end.getUTCMonth() !== now.getUTCMonth()) end.setUTCDate(0);
    return { start: new Date(Date.UTC(year, first.getUTCMonth(), 1)), end };
  }
  const length = (period === "7d" ? 7 : period === "30d" ? 30 : 91) * DAY;
  return { start: new Date(first.getTime() - length), end: new Date(now.getTime() - length) };
}

export function fillBuckets(buckets: Bucket[], rows: DayRow[]): SalesPoint[] {
  return buckets.map((b) => {
    const inside = rows.filter((r) => r.day >= b.start && r.day < b.end);
    return {
      short: b.short,
      full: b.full,
      total: inside.reduce((n, r) => n + r.total, 0),
      orders: inside.reduce((n, r) => n + r.orders, 0),
    };
  });
}

// "up 12%", "down 8%", "the same", or null when there is nothing to compare with.
export function change(current: number, previous: number): string | null {
  if (previous <= 0) return null;
  const pct = Math.round(((current - previous) / previous) * 100);
  return pct === 0 ? "about the same" : `${pct > 0 ? "up" : "down"} ${Math.abs(pct)}%`;
}

// Round axis steps (1, 2 or 5 times a power of ten), from 0 to just above max.
export function axisTicks(max: number): number[] {
  if (max <= 0) return [0];
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = ([1, 2, 5, 10].find((m) => m * power >= rough) ?? 10) * power;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

export type Slice = { name: string; note?: string; href?: string; total: number };

// The biggest few, with the rest added together so the parts still make the whole.
export function topSlices(rows: Slice[], limit: number): Slice[] {
  const sorted = [...rows].sort((a, b) => b.total - a.total);
  if (sorted.length <= limit) return sorted;
  const rest = sorted.slice(limit - 1);
  return [...sorted.slice(0, limit - 1), { name: `${rest.length} others`, total: rest.reduce((n, r) => n + r.total, 0) }];
}
