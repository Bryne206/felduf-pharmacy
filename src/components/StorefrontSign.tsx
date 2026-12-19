"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import s from "./StorefrontSign.module.css";

/*  The night shop sign, rebuilt in 3D for the home page.
    When the section scrolls into view, the pieces fly in from all sides and
    lock into place once, then the sign "switches on".

    - Without JavaScript, or with "reduce motion" turned on, the finished
      sign is shown straight away.
    - The motion is plain CSS transforms and opacity, so phones animate it on
      the GPU without running any code per frame.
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

const pieceStyle = (p: Piece) =>
  ({
    "--x": `calc(${p.x} * var(--u))`,
    "--y": `calc(${p.y} * var(--u))`,
    "--z": `calc(${p.z} * var(--u))`,
    "--rx": `${p.rx}deg`,
    "--ry": `${p.ry}deg`,
    "--rz": `${p.rz}deg`,
    "--sc": p.sc ?? 1,
    "--d": `${p.d}s`,
  }) as CSSProperties;

export default function StorefrontSign() {
  const ref = useRef<HTMLElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Hide the pieces, then play once the section is properly on screen.
    el.classList.add(s.armed);
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          // Two frames so the scattered state is painted before it animates.
          requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add(s.play)));
        }
      },
      { threshold: 0.45 }
    );
    io.observe(el);

    // A gentle tilt that follows the mouse on desktop, after the sign is built.
    const board = boardRef.current;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (!board || !el.classList.contains(s.play)) return;
      const r = el.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        board.style.setProperty("--tilt-x", `${(-ny * 6).toFixed(2)}deg`);
        board.style.setProperty("--tilt-y", `${(nx * 8).toFixed(2)}deg`);
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(raf);
      board?.style.setProperty("--tilt-x", "0deg");
      board?.style.setProperty("--tilt-y", "0deg");
    };
    if (fine) {
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
    }
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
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
              style={pieceStyle({ x: -60, y: -10, z: 60, rx: 20, ry: -120, rz: -20, d: 0, sc: 0.6 })}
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
                  style={pieceStyle({ x: 0, y: -34 - i * 3, z: 22, rx: -100, ry: 0, rz: (i - 2.5) * 8, d: 0.12 + i * 0.05 })}
                >
                  {c}
                </span>
              ))}
            </span>
            <span
              className={`${s.piece} ${s.cross}`}
              style={pieceStyle({ x: 40, y: -20, z: 80, rx: 0, ry: 180, rz: 225, d: 0.55, sc: 0.2 })}
            />
          </div>

          <div className={s.rowMain} aria-hidden="true">
            {"PHARMACY".split("").map((c, i) => (
              <span key={i} className={`${s.piece} ${s.orange}`} data-l={c} style={pieceStyle(PHARMACY[i])}>
                {c}
              </span>
            ))}
          </div>

          <p
            className={`${s.piece} ${s.tagline}`}
            aria-hidden="true"
            style={pieceStyle({ x: 0, y: 18, z: 20, rx: 85, ry: 0, rz: 0, d: 0.95 })}
          >
            Home of quality and affordable medicines
          </p>
        </div>
        <div className={s.floor} aria-hidden="true" />
      </div>
    </section>
  );
}
