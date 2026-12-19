"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

// Hides the public header, footer and WhatsApp button inside /admin,
// so the admin area has only its own bar.
export default function SiteChrome({
  top,
  bottom,
  children,
}: {
  top: React.ReactNode;
  bottom: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const inAdmin = pathname.startsWith("/admin");

  // Remember that this tab has moved between pages of the site, so the
  // "Back" buttons (BackBar) know a previous page of ours exists.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    try {
      sessionStorage.setItem("felduf:navigated", "1");
    } catch {}
  }, [pathname]);

  return (
    <>
      {!inAdmin && top}
      <main className="flex-1">{children}</main>
      {!inAdmin && bottom}
    </>
  );
}
