import Link from "next/link";
import { config } from "@/lib/config";
import { getCartCount } from "@/lib/cart";
import Icon from "./Icons";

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
    <header className="site-header">
      <div className="wrap site-header__bar">
        <Link href="/" className="brand" aria-label={config.name}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/felduf-mark.svg" alt="" className="brand__mark" />
          <span className="brand__name">{config.name}</span>
        </Link>

        {/* Plain GET form: goes to /shop?q=... */}
        <form action="/shop" className="site-search" role="search">
          <label className="sr-only" htmlFor="site-q">Search products</label>
          <input id="site-q" name="q" className="input" placeholder="Search medicines and equipment" />
          <button className="btn btn--primary">Search</button>
        </form>

        <div className="site-header__actions">
          <Link href="/cart" className="cart-link" aria-label="Cart">
            <Icon name="cart" />
            <span>Cart</span>
            {count > 0 && <span className="cart-link__count">{count}</span>}
          </Link>

          {/* Phone menu: no JavaScript needed */}
          <details className="menu">
            <summary aria-label="Menu">Menu</summary>
            <div className="menu__panel">
              {links.map((l) => (
                <Link key={l.href} href={l.href}>
                  {l.label}
                </Link>
              ))}
            </div>
          </details>
        </div>
      </div>

      <nav className="site-nav" aria-label="Main">
        <div className="wrap site-nav__list">
          {links.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
