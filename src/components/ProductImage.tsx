"use client";

import { useState } from "react";
import { EquipmentIcon, PillIcon } from "./Icons";

// Shows the product photo if `imageUrl` is set, otherwise a tidy placeholder.
// Photos are always shown whole (scaled to fit, never cropped or stretched).
// To swap images later: put files in /public/products and set imageUrl to
// "/products/your-file.jpg" (or any full https:// URL) in the admin.
export default function ProductImage({
  src,
  alt,
  kind,
  className = "",
  priority = false,
}: {
  src?: string | null;
  alt: string;
  kind: "MEDICINE" | "EQUIPMENT";
  className?: string;
  priority?: boolean; // on screen when the page opens: load straight away
}) {
  // If the photo can't be loaded, fall back to the tidy placeholder below.
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        onError={() => setFailed(true)}
        className={`h-full w-full object-contain ${className}`}
      />
    );
  }
  const Icon = kind === "MEDICINE" ? PillIcon : EquipmentIcon;
  return (
    <div
      role="img"
      aria-label={alt}
      className={`grid h-full w-full place-items-center bg-gradient-to-br from-brand-soft to-paper text-brand/60 ${className}`}
    >
      <Icon className="h-1/3 w-1/3" />
    </div>
  );
}
