"use client";

import { useEffect, type RefObject } from "react";

// Slowly moves a sideways-scrolling row along by one item every few seconds,
// and wraps back to the start at the end. It stops while someone touches,
// hovers or tabs into the row (and for a few seconds after), while the row
// is off screen, when the row doesn't overflow (e.g. a grid on desktop), and
// for anyone who has "reduce motion" turned on.
export function useAutoScroll(ref: RefObject<HTMLElement | null>, { every = 3500, enabled = true } = {}) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let visible = false;
    let pausedUntil = 0;
    const pause = (ms = 5000) => {
      pausedUntil = Date.now() + ms;
    };
    const hold = () => pause(60_000); // while a finger or mouse is on it
    const release = () => pause(5000);

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.4 });
    io.observe(el);

    const tick = () => {
      if (!visible || document.hidden || Date.now() < pausedUntil) return;
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 4) return; // nothing to scroll
      const first = el.firstElementChild as HTMLElement | null;
      const gap = parseFloat(getComputedStyle(el).columnGap || "0") || 0;
      const step = (first?.offsetWidth ?? el.clientWidth * 0.8) + gap;
      if (el.scrollLeft >= max - 4) el.scrollTo({ left: 0, behavior: "smooth" });
      else el.scrollBy({ left: step, behavior: "smooth" });
    };
    const timer = window.setInterval(tick, every);

    el.addEventListener("pointerdown", hold);
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);
    el.addEventListener("touchstart", hold, { passive: true });
    el.addEventListener("touchend", release);
    el.addEventListener("mouseenter", hold);
    el.addEventListener("mouseleave", release);
    el.addEventListener("focusin", hold);
    el.addEventListener("focusout", release);
    el.addEventListener("wheel", release, { passive: true });

    return () => {
      window.clearInterval(timer);
      io.disconnect();
      el.removeEventListener("pointerdown", hold);
      el.removeEventListener("pointerup", release);
      el.removeEventListener("pointercancel", release);
      el.removeEventListener("touchstart", hold);
      el.removeEventListener("touchend", release);
      el.removeEventListener("mouseenter", hold);
      el.removeEventListener("mouseleave", release);
      el.removeEventListener("focusin", hold);
      el.removeEventListener("focusout", release);
      el.removeEventListener("wheel", release);
    };
  }, [ref, every, enabled]);
}
