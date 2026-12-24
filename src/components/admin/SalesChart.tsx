"use client";

import { useState } from "react";
import { axisTicks, type SalesPoint } from "@/lib/analytics";
import { formatMoney } from "@/lib/money";

const axisLabel = (cedis: number, compact: boolean) =>
  compact && cedis > 0 ? `${cedis / 1000}K` : cedis.toLocaleString("en-GB");

// Column chart of money paid. Hover, tap or use the arrow keys to read a bar.
export default function SalesChart({ points, label }: { points: SalesPoint[]; label: string }) {
  const [at, setAt] = useState<number | null>(null);
  const n = points.length;
  const ticks = axisTicks(Math.max(...points.map((p) => p.total)) / 100);
  const top = ticks[ticks.length - 1] || 1;
  const every = n === 12 ? 1 : Math.ceil(n / 6);
  const picked = at === null ? null : points[at];
  const centre = at === null ? 0 : ((at + 0.5) / n) * 100;

  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setAt(Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * n))));
  };
  const onKey = (e: React.KeyboardEvent) => {
    const last = n - 1;
    const next =
      e.key === "ArrowLeft" ? Math.max(0, (at ?? n) - 1)
      : e.key === "ArrowRight" ? Math.min(last, (at ?? -1) + 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (next === null) return;
    e.preventDefault();
    setAt(next);
  };

  return (
    <div className="flex text-[11px] text-muted">
      <div className="relative mr-2 h-44 w-9 shrink-0 text-right tabular-nums sm:h-56" aria-hidden>
        {ticks.map((t) => (
          <span key={t} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${(t / top) * 100}%` }}>
            {axisLabel(t, top >= 10_000)}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div
          className="relative h-44 touch-pan-y rounded-sm sm:h-56"
          tabIndex={0}
          role="group"
          aria-label={`${label}. Use the left and right arrow keys to read each bar.`}
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}
          onKeyDown={onKey}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && setAt((v) => v ?? n - 1)}
          onBlur={() => setAt(null)}
        >
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(t / top) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end">
            {points.map((p, i) => (
              <div key={p.full} className="flex h-full min-w-0 flex-1 items-end justify-center px-px">
                <div
                  className={`w-full max-w-6 rounded-t bg-brand transition-opacity dark:bg-[#5a96da] ${at !== null && at !== i ? "opacity-40" : ""}`}
                  style={{ height: `${(p.total / 100 / top) * 100}%`, minHeight: p.total > 0 ? 2 : 0 }}
                />
              </div>
            ))}
          </div>
          {picked && (
            <div
              className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-lg border border-line bg-card px-3 py-2 text-xs shadow-soft"
              style={{ left: `${centre}%`, transform: `translateX(-${centre}%)` }}
            >
              <div className="text-sm font-semibold text-ink">{formatMoney(picked.total)}</div>
              <div>{picked.orders} paid order{picked.orders === 1 ? "" : "s"}</div>
              <div>{picked.full}</div>
            </div>
          )}
          <p className="sr-only" aria-live="polite">
            {picked && `${picked.full}: ${formatMoney(picked.total)}, ${picked.orders} paid orders`}
          </p>
        </div>
        <div className="mt-1.5 flex" aria-hidden>
          {points.map((p, i) => (
            <div key={p.full} className="flex h-4 min-w-0 flex-1 justify-center">
              {(n - 1 - i) % every === 0 && <span className="whitespace-nowrap">{p.short}</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
