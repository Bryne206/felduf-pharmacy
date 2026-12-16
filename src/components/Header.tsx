import Link from "next/link";
import { config } from "@/lib/config";
import { getCartCount } from "@/lib/cart";
import { CartIcon, MenuIcon } from "./Icons";

const links = [
  { href: "/shop?kind=MEDICINE", label: "Medicines" },
  { href: "/shop?kind=EQUIPMENT", label: "Equipment" },
  { href: "/news", label: "News & offers" },
  { href: "/quote", label: "Request a quote" },
  { href: "/track", label: "Track order" },
];

export default async function Header() {
  const count = await getCartCount();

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
          <Link href="/cart" className="btn btn-ghost relative !px-4" aria-label="Cart">
            <CartIcon className="h-5 w-5" />
            <span className="hidden sm:inline">Cart</span>
            {count > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-xs font-bold text-ink">
                {count}
              </span>
            )}
          </Link>

          {/* Mobile menu: no JavaScript needed */}
          <details className="relative md:hidden">
            <summary className="btn btn-ghost cursor-pointer list-none !px-3" aria-label="Menu">
              <MenuIcon className="h-5 w-5" />
            </summary>
            <div className="card absolute right-0 mt-2 w-52 p-2">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="block rounded-lg px-3 py-2 text-sm font-medium hover:bg-brand-soft"
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
