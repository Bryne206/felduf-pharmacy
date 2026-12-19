import Link from "next/link";
import { config, whatsappLink } from "@/lib/config";
import { getNavCategories } from "@/lib/nav";
import { CartIcon, WhatsAppIcon } from "./Icons";
import CartBadge from "./CartBadge";
import MobileMenu from "./MobileMenu";
import ThemeToggle from "./ThemeToggle";
import CategoryMenu from "./shop/CategoryMenu";

const links = [
  { href: "/shop", label: "Shop" },
  { href: "/news", label: "News & offers" },
  { href: "/quote", label: "Request a quote" },
  { href: "/about", label: "About us" },
  { href: "/track", label: "Track order" },
];

function SearchBox({ id, className = "" }: { id: string; className?: string }) {
  return (
    <form action="/shop" role="search" className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">Search products</label>
      <input
        id={id}
        name="q"
        type="search"
        placeholder="Search products…"
        className="input h-11 !rounded-full !pl-5 !pr-14"
      />
      <button
        className="absolute right-1 top-1 grid h-9 w-11 place-items-center rounded-full bg-brand text-white transition hover:bg-brand-dark"
        aria-label="Search"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="h-4 w-4" aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      </button>
    </form>
  );
}

export default async function Header() {
  const categories = await getNavCategories();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
      {/* Row 1: logo, search, account and cart */}
      <div className="container-page flex h-16 items-center gap-3 sm:h-[4.5rem] sm:gap-6">
        <Link href="/" className="shrink-0" aria-label={config.name}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/felduf-logo-sm.webp" alt={config.name} width={275} height={240} fetchPriority="high" className="h-12 w-auto sm:h-14" />
        </Link>

        <SearchBox id="header-search" className="hidden flex-1 md:block md:max-w-2xl md:mx-auto" />

        <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-0">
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
          <MobileMenu links={links} categories={categories} />
        </div>
      </div>

      {/* Phones: search gets its own row */}
      <div className="container-page pb-3 md:hidden">
        <SearchBox id="header-search-m" />
      </div>

      {/* Row 2 (tablet and up): categories, pages and the two quick ways to reach a pharmacist */}
      <div className="hidden border-t border-line bg-brand-soft/60 md:block">
        <div className="container-page flex h-12 items-center gap-2">
          {categories.length > 0 && <CategoryMenu categories={categories} />}
          <nav className="flex items-center gap-1 text-sm font-medium">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-full px-3 py-1.5 text-muted transition hover:bg-card hover:text-brand">
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto hidden items-center gap-2 lg:flex">
            <a
              href={whatsappLink("Hello, I'd like to send a prescription.")}
              target="_blank"
              rel="noopener"
              className="btn btn-primary !py-1.5 text-sm"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden>
                <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
                <path d="M14 3v5h5M12 18v-6M9 15l3-3 3 3" />
              </svg>
              Send a prescription
            </a>
            <a
              href={whatsappLink("Hello, I'd like to speak to a pharmacist.")}
              target="_blank"
              rel="noopener"
              className="btn btn-whatsapp !py-1.5 text-sm"
            >
              <WhatsAppIcon className="h-4 w-4" /> Talk to a pharmacist
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
