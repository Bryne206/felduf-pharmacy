"use client";

import { useState } from "react";

// Phones: a "Filters" button opens and closes the filter panel, so products come first.
// Desktop (1024px and up): the panel is always visible and the button is hidden (see store.css).
export default function FilterToggle({
  activeCount,
  children,
}: {
  activeCount: number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="filter-toggle">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="filter-toggle__button"
      >
        <span>
          Filters &amp; sort
          {activeCount > 0 && <span className="filter-toggle__count">{activeCount}</span>}
        </span>
        <span aria-hidden>{open ? "−" : "+"}</span>
      </button>
      <div className={`filter-toggle__panel${open ? " is-open" : ""}`}>{children}</div>
    </div>
  );
}
