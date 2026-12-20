"use client";

import { useEffect, useState } from "react";

// Hero background that fades from one photo to the next, forever.
// Every photo is in the page from the start, so the next one is already
// loaded when its turn comes. The first one loads with high priority.
const SHOW_MS = 6000;

export default function HeroSlides({ images }: { images: string[] }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (images.length < 2) return;
    const id = window.setInterval(() => {
      // Don't run on in a hidden tab; carry on where it was when they come back.
      if (document.visibilityState === "visible") setActive((i) => (i + 1) % images.length);
    }, SHOW_MS);
    return () => window.clearInterval(id);
  }, [images.length]);

  return (
    <div className="absolute inset-0" aria-hidden>
      {images.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          src={src}
          alt=""
          width={1920}
          height={1280}
          fetchPriority={i === 0 ? "high" : "low"}
          decoding="async"
          className={`hero-slide absolute inset-0 h-full w-full object-cover ${i === active ? "is-active" : ""}`}
        />
      ))}
    </div>
  );
}
