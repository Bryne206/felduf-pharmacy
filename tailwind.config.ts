import type { Config } from "tailwindcss";

/*  FELDUF COLOURS: the ONLY place you need to edit colours.
    The light and dark values live as CSS variables in globals.css
    (:root and .dark); here we just point the Tailwind names at them so
    every `bg-paper`, `text-ink`, `text-brand` … flips automatically. */
const colors = {
  brand: "rgb(var(--c-brand) / <alpha-value>)", // Felduf blue: links, headings, outlines
  "brand-dark": "rgb(var(--c-brand-dark) / <alpha-value>)", // hover colour
  "brand-soft": "rgb(var(--c-brand-soft) / <alpha-value>)", // pale blue backgrounds
  accent: "rgb(var(--c-accent) / <alpha-value>)", // Felduf orange
  teal: "rgb(var(--c-teal) / <alpha-value>)", // Felduf cyan/teal from the capsule
  ink: "rgb(var(--c-ink) / <alpha-value>)", // main text
  "ink-fixed": "#0F1C32", // a fixed dark surface (dark badges, footer) — same in both modes
  paper: "rgb(var(--c-paper) / <alpha-value>)", // page background
  card: "rgb(var(--c-card) / <alpha-value>)", // cards and inputs
  muted: "rgb(var(--c-muted) / <alpha-value>)", // grey text
  line: "rgb(var(--c-line) / <alpha-value>)", // borders
};

/* THE FELDUF GRADIENT:
   Used by buttons, banners and the logo files in /public/brand. */
const gradient = {
  from: "#1b70d8ff",
  mid: "#4BAFEC",
  to: "#40E8FC",
  angle: "165deg",
  orangeFrom: "#F8B73D",
  orangeTo: "#F6A029",
};

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { ...colors, grad: { from: gradient.from, mid: gradient.mid, to: gradient.to } },
      // read in globals.css with theme('felduf.angle') and so on
      felduf: gradient,
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgb(23 37 42 / 0.04), 0 8px 24px -8px rgb(23 37 42 / 0.10)",
      },
    },
  },
  plugins: [],
};

export default config;
