"use client";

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
  const inAdmin = usePathname().startsWith("/admin");
  return (
    <>
      {!inAdmin && top}
      <main className="flex-1">{children}</main>
      {!inAdmin && bottom}
    </>
  );
}
