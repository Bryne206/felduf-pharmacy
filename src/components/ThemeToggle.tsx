"use client";

import { useEffect, useState } from "react";

const EVENT = "theme:changed";

// Flips the `dark` class on <html> and remembers the choice. The initial
// class is set by a tiny script in the layout, so there's no flash on load.
// Every toggle on the page stays in sync (header icon and the one in the menu).
export default function ThemeToggle({ variant = "icon" }: { variant?: "icon" | "row" }) {
  const [dark, setDark] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const read = () => setDark(document.documentElement.classList.contains("dark"));
    read();
    setReady(true);
    window.addEventListener(EVENT, read);
    return () => window.removeEventListener(EVENT, read);
  }, []);

  function toggle() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("felduf-theme", next ? "dark" : "light");
    } catch {
      /* private mode: just skip saving */
    }
    window.dispatchEvent(new Event(EVENT));
  }

  const on = ready && dark;

  if (variant === "row") {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={toggle}
        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium hover:bg-brand-soft"
      >
        <span>Dark mode</span>
        <span
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 motion-reduce:transition-none ${
            on ? "bg-brand" : "bg-line"
          }`}
          aria-hidden
        >
          <span
            className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 motion-reduce:transition-none ${
              on ? "translate-x-[1.375rem]" : "translate-x-0.5"
            }`}
          />
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="btn btn-ghost relative !px-3"
      aria-label={on ? "Switch to light mode" : "Switch to dark mode"}
      title={on ? "Light mode" : "Dark mode"}
    >
      {/* Sun and moon cross-fade and turn as you switch. */}
      <span className="relative block h-5 w-5" aria-hidden>
        <svg
          viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
          className={`absolute inset-0 h-5 w-5 transition-all duration-300 motion-reduce:transition-none ${on ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-50 opacity-0"}`}
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
        <svg
          viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
          className={`absolute inset-0 h-5 w-5 transition-all duration-300 motion-reduce:transition-none ${on ? "rotate-90 scale-50 opacity-0" : "rotate-0 scale-100 opacity-100"}`}
        >
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      </span>
    </button>
  );
}
