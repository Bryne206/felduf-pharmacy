import Link from "next/link";
import { config } from "@/lib/config";
import { CartIcon } from "./Icons";
import CartBadge from "./CartBadge";
import MobileMenu from "./MobileMenu";
import ThemeToggle from "./ThemeToggle";

const links = [
  { href: "/shop?kind=MEDICINE", label: "Medicines" },
  { href: "/shop?kind=EQUIPMENT", label: "Equipment" },
  { href: "/news", label: "News & offers" },
  { href: "/quote", label: "Request a quote" },
  { href: "/about", label: "About us" },
  { href: "/track", label: "Track order" },
];

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
      <div className="container-page flex h-14 items-center justify-between gap-2 sm:h-16 sm:gap-4">
        <Link href="/" className="flex min-w-0 items-center gap-2 sm:gap-2.5" aria-label={config.name}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/felduf-mark.svg" alt="" className="h-9 w-9 object-contain sm:h-10 sm:w-10" />
          <span className="truncate font-display text-base font-semibold leading-tight sm:text-lg">{config.name}</span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="text-muted transition hover:text-brand">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <Link href="/account" className="btn btn-ghost !px-3" aria-label="My account" title="My account">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-5 w-5" aria-hidden>
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
            </svg>
          </Link>
          <Link href="/cart" className="btn btn-ghost relative !px-4" aria-label="Cart">
            <CartIcon className="h-5 w-5" />
            <span className="hidden sm:inline">Cart</span>
            <CartBadge />
          </Link>

          <MobileMenu links={links} />
        </div>
      </div>
    </header>
  );
}
