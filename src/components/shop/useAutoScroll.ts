"use client";

import { useCallback, useEffect, useState, type RefObject } from "react";

// Slowly moves a sideways-scrolling row along by one item every few seconds.
// It stops while someone touches, hovers or tabs into the row (and for a few
// seconds after), while the row is off screen, when the row doesn't overflow
// (e.g. a grid on desktop), and for anyone who has "reduce motion" turned on.
//
// Endless loop: pass `count` (the number of real items). When the items don't
// fit, the hook returns loop = true and the row should render its items twice.
// Once the row reaches the second copy it is moved back by exactly one copy's
// width without animation; both copies look the same, so the jump can't be
// seen and the row seems to go on forever, by itself or when swiped.
export function useAutoScroll(
  ref: RefObject<HTMLElement | null>,
  { every = 3500, enabled = true, count = 0 }: { every?: number; enabled?: boolean; count?: number } = {},
) {
  const [loop, setLoop] = useState(false);

  // Width of one full set of items, or 0 when the second copy isn't there.
  const setWidth = useCallback(() => {
    const el = ref.current;
    if (!el || !count || el.children.length < count * 2) return 0;
    const a = el.children[0] as HTMLElement;
    const b = el.children[count] as HTMLElement;
    return b.offsetLeft - a.offsetLeft;
  }, [ref, count]);

  const jump = (el: HTMLElement, left: number) => el.scrollTo({ left, behavior: "instant" as ScrollBehavior });

  // Back into the first copy if the row has moved into the second.
  const wrap = useCallback(() => {
    const el = ref.current;
    const w = setWidth();
    if (el && w > 0 && el.scrollLeft >= w - 2) jump(el, el.scrollLeft - w);
  }, [ref, setWidth]);

  // For arrow buttons: one screen along, wrapping round in both directions.
  const step = useCallback(
    (dir: 1 | -1) => {
      const el = ref.current;
      if (!el) return;
      const w = setWidth();
      if (w > 0) {
        if (dir === 1) wrap();
        else if (el.scrollLeft < el.clientWidth) jump(el, el.scrollLeft + w);
      }
      el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
    },
    [ref, setWidth, wrap],
  );

  // Do the real items overflow the row? Checked again when its size changes.
  useEffect(() => {
    const el = ref.current;
    if (!el || !count) return;
    const check = () => {
      const first = el.children[0] as HTMLElement | undefined;
      const last = el.children[count - 1] as HTMLElement | undefined;
      if (!first || !last || !last.offsetWidth) return setLoop(false);
      setLoop(last.offsetLeft + last.offsetWidth - first.offsetLeft > el.clientWidth + 4);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, count]);

  // After any scrolling settles (swipe, arrows or the timer), wrap if needed.
  // Never while a finger is still on the row, so it can't fight a swipe.
  useEffect(() => {
    const el = ref.current;
    if (!el || !loop) return;
    let t = 0;
    let down = false;
    const later = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => !down && wrap(), 150);
    };
    const press = () => {
      down = true;
    };
    const lift = () => {
      down = false;
      later();
    };
    el.addEventListener("scroll", later, { passive: true });
    el.addEventListener("touchstart", press, { passive: true });
    el.addEventListener("touchend", lift);
    el.addEventListener("touchcancel", lift);
    return () => {
      window.clearTimeout(t);
      el.removeEventListener("scroll", later);
      el.removeEventListener("touchstart", press);
      el.removeEventListener("touchend", lift);
      el.removeEventListener("touchcancel", lift);
    };
  }, [ref, loop, wrap]);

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
      const stepBy = (first?.offsetWidth ?? el.clientWidth * 0.8) + gap;
      if (setWidth() > 0) {
        wrap();
        el.scrollBy({ left: stepBy, behavior: "smooth" });
      } else if (el.scrollLeft >= max - 4) el.scrollTo({ left: 0, behavior: "smooth" });
      else el.scrollBy({ left: stepBy, behavior: "smooth" });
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
  }, [ref, every, enabled, setWidth, wrap]);

  return { loop, step };
}
