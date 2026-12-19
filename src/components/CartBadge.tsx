"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

function readCount() {
  const m = document.cookie.match(/(?:^|;\s*)cart_n=(\d+)/);
  return m ? Number(m[1]) : 0;
}

// Reads the item count from a small cookie in the browser, so the header
// doesn't make every page render on the server just to show this number.
export default function CartBadge() {
  const [count, setCount] = useState(0);
  const pathname = usePathname();
  useEffect(() => {
    setCount(readCount());
    const update = () => setCount(readCount());
    window.addEventListener("cart:changed", update);
    window.addEventListener("focus", update);
    return () => {
      window.removeEventListener("cart:changed", update);
      window.removeEventListener("focus", update);
    };
  }, [pathname]);

  if (count <= 0) return null;
  return (
    <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-xs font-bold text-ink-fixed animate-[pop_.25s_ease-out]">
      {count}
    </span>
  );
}
