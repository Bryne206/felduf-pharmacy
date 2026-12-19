"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";

// Hidden way for staff to reach the admin area from inside the installed app,
// where there's no address bar: tap the copyright line 5 times within 3 seconds.
// It looks and behaves like plain text to customers. The admin area is still
// protected by the staff login; this only saves typing the address.
const TAPS = 5;
const WINDOW_MS = 3000;

export default function StaffDoor({ children, className }: { children: React.ReactNode; className?: string }) {
  const router = useRouter();
  const taps = useRef<number[]>([]);

  const onTap = () => {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < WINDOW_MS), now];
    if (taps.current.length >= TAPS) {
      taps.current = [];
      router.push("/admin");
    }
  };

  return (
    <div className={className} onClick={onTap} style={{ WebkitTapHighlightColor: "transparent" }}>
      {children}
    </div>
  );
}
