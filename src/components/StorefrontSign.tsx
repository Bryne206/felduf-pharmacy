"use client";

import { useEffect, useRef } from "react";
import s from "./StorefrontSign.module.css";

/*  The night shop sign, rebuilt in 3D for the home page.
    The pieces follow the scroll: scrolling down brings them in from all
    sides until they lock into place and the sign "switches on"; scrolling
    back up sends each one slowly back where it came from.

    - Without JavaScript, or with "reduce motion" turned on, the finished
      sign is shown and nothing moves.
    - Only transform and opacity change, so phones animate it on the GPU.
      Work runs only while the section is on screen and the scroll moves.
    - The emblem is the shop's own logo file, so it follows any logo update. */

type Piece = { x: number; y: number; z: number; rx: number; ry: number; rz: number; d: number; sc?: number };

// Where each PHARMACY letter starts (in sign units, 1u ≈ 1% of the sign width).
// z stays positive so no piece passes behind the board while it spins in.
const PHARMACY: Piece[] = [
  { x: -46, y: 30, z: 46, rx: 70, ry: -90, rz: -30, d: 0.32 },
  { x: -30, y: -38, z: 22, rx: -80, ry: 40, rz: 20, d: 0.38 },
  { x: -14, y: 42, z: 38, rx: 90, ry: -30, rz: 35, d: 0.44 },
  { x: -4, y: -46, z: 16, rx: -60, ry: 80, rz: -25, d: 0.5 },
  { x: 8, y: 40, z: 54, rx: 80, ry: -70, rz: 30, d: 0.56 },
  { x: 18, y: -40, z: 26, rx: -90, ry: 30, rz: -40, d: 0.62 },
  { x: 32, y: 36, z: 34, rx: 60, ry: 90, rz: 25, d: 0.68 },
  { x: 46, y: -32, z: 18, rx: -70, ry: -60, rz: -20, d: 0.74 },
];

// The start position travels to the browser as a data attribute.
// d is the order pieces arrive in (0 = first, 0.95 = last).
const pieceData = (p: Piece) => ({
  "data-from": [p.x, p.y, p.z, p.rx, p.ry, p.rz, p.d, p.sc ?? 1].join(","),
});

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = (v: number) => 1 - Math.pow(1 - v, 3);

export default function StorefrontSign() {
  const ref = useRef<HTMLElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const board = boardRef.current;
    if (!board) return;
    const pieces = Array.from(el.querySelectorAll<HTMLElement>("[data-from]")).map((node) => {
      const [x, y, z, rx, ry, rz, d, sc] = node.dataset.from!.split(",").map(Number);
      return { node, x, y, z, rx, ry, rz, sc, start: (d / 0.95) * 0.55 };
    });
    el.classList.add(s.armed);

    let target = 0; // where the scroll says the sign should be (0 = apart, 1 = built)
    let shown = -1; // where it is drawn now; eases towards target
    let tiltX = 0;
    let tiltY = 0;
    let raf = 0;
    let onScreen = false;

    const measure = () => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // Starts as the section's top enters the screen, finished once its
      // middle reaches the middle of the screen.
      const from = vh * 0.95;
      const to = vh * 0.5 - r.height / 2;
      target = clamp01((from - r.top) / (from - to));
    };

    const draw = (p: number) => {
      const u = board.offsetWidth / 100;
      for (const k of pieces) {
        const e = easeOut(clamp01((p - k.start) / 0.45));
        const f = 1 - e;
        if (f < 0.0005) {
          k.node.style.transform = "";
          k.node.style.opacity = "";
          continue;
        }
        k.node.style.transform =
          `translate3d(${(k.x * u * f).toFixed(1)}px,${(k.y * u * f).toFixed(1)}px,${(k.z * u * f).toFixed(1)}px) ` +
          `rotateX(${(k.rx * f).toFixed(1)}deg) rotateY(${(k.ry * f).toFixed(1)}deg) rotateZ(${(k.rz * f).toFixed(1)}deg) ` +
          `scale(${(1 - (1 - k.sc) * f).toFixed(3)})`;
        k.node.style.opacity = clamp01(e * 2.2).toFixed(3);
      }
      const b = 1 - easeOut(clamp01(p / 0.8));
      board.style.transform =
        `translateY(${(6 * u * b).toFixed(1)}px) rotateX(${(38 * b + tiltX).toFixed(2)}deg) ` +
        `rotateY(${tiltY.toFixed(2)}deg) scale(${(1 - 0.08 * b).toFixed(3)})`;
      el.classList.toggle(s.lit, p > 0.97);
    };

    const tick = () => {
      raf = 0;
      // Ease towards the scroll position so it glides rather than jumps.
      shown = shown < 0 ? target : shown + (target - shown) * 0.14;
      if (Math.abs(target - shown) < 0.001) shown = target;
      draw(shown);
      if (shown !== target) raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onScroll = () => {
      if (!onScreen) return;
      measure();
      kick();
    };

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) onScroll();
    });
    io.observe(el);
    measure();
    draw((shown = target));
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    // A gentle tilt that follows the mouse on desktop, once the sign is built.
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const onMove = (e: PointerEvent) => {
      if (shown < 1) return;
      const r = el.getBoundingClientRect();
      tiltX = -((e.clientY - r.top) / r.height - 0.5) * 6;
      tiltY = ((e.clientX - r.left) / r.width - 0.5) * 8;
      draw(shown);
    };
    const onLeave = () => {
      tiltX = tiltY = 0;
      draw(shown);
    };
    if (fine) {
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
    }
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <section ref={ref} className={s.scene} aria-label="Our shop sign">
      <div className={s.sky} aria-hidden="true" />
      <div className={s.stage}>
        <div
          ref={boardRef}
          className={s.board}
          role="img"
          aria-label="Felduf Pharmacy. Home of quality and affordable medicines."
        >
          <div className={s.glow} aria-hidden="true" />
          <div className={s.rowTop} aria-hidden="true">
            <span
              className={`${s.piece} ${s.emblem}`}
              {...pieceData({ x: -60, y: -10, z: 60, rx: 20, ry: -120, rz: -20, d: 0, sc: 0.6 })}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/felduf-mark.svg" alt="" width={296} height={212} />
            </span>
            <span className={s.word}>
              {"FELDUF".split("").map((c, i) => (
                <span
                  key={i}
                  className={`${s.piece} ${s.blue}`}
                  data-l={c}
                  {...pieceData({ x: 0, y: -34 - i * 3, z: 22, rx: -100, ry: 0, rz: (i - 2.5) * 8, d: 0.12 + i * 0.05 })}
                >
                  {c}
                </span>
              ))}
            </span>
            <span
              className={`${s.piece} ${s.cross}`}
              {...pieceData({ x: 40, y: -20, z: 80, rx: 0, ry: 180, rz: 225, d: 0.55, sc: 0.2 })}
            />
          </div>

          <div className={s.rowMain} aria-hidden="true">
            {"PHARMACY".split("").map((c, i) => (
              <span key={i} className={`${s.piece} ${s.orange}`} data-l={c} {...pieceData(PHARMACY[i])}>
                {c}
              </span>
            ))}
          </div>

          <p
            className={`${s.piece} ${s.tagline}`}
            aria-hidden="true"
            {...pieceData({ x: 0, y: 18, z: 20, rx: 85, ry: 0, rz: 0, d: 0.95 })}
          >
            Home of quality and affordable medicines
          </p>
        </div>
        <div className={s.floor} aria-hidden="true" />
      </div>
    </section>
  );
}
