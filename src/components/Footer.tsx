import Link from "next/link";
import { config, whatsappLink } from "@/lib/config";
import InstallLink from "./InstallLink";
import StaffDoor from "./StaffDoor";

const linkCls = "transition hover:text-white";

// Link row along the bottom, the same pages as the header.
const pages = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/news", label: "News & offers" },
  { href: "/quote", label: "Request a quote" },
  { href: "/about", label: "About us" },
  { href: "/track", label: "Track order" },
];

function Column({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <p className="text-base font-semibold text-white">{title}</p>
      <ul className="mt-4 space-y-3 sm:mt-5 sm:space-y-4">{children}</ul>
    </div>
  );
}

export default function Footer() {
  const town = config.address.split(",")[0];
  const socials = [
    { label: "WhatsApp", href: whatsappLink("Hello, I have a question.") },
    { label: "Facebook", href: config.social.facebook },
    { label: "Instagram", href: config.social.instagram },
    { label: "TikTok", href: config.social.tiktok },
  ].filter((s) => s.href);

  return (
    <footer className="relative mt-20 overflow-hidden bg-ink-fixed text-[15px] text-white/70 dark:bg-[#1E2127]">
      {/* Big faint name behind the bottom of the footer */}
      <p
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-[18%] select-none whitespace-nowrap text-center font-display text-[21vw] font-bold leading-none tracking-tight text-white/[0.035]"
      >
        FELDUF
      </p>

      <div className="container-page relative grid grid-cols-2 gap-x-6 gap-y-10 pt-12 md:pt-16 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr] lg:gap-8">
        <div className="col-span-2 lg:col-span-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/felduf-logo-sm.webp" alt={config.name} width={275} height={240} loading="lazy" className="h-20 w-auto" />
          <p className="mt-5 max-w-xs font-display text-2xl leading-snug text-white sm:text-3xl">
            Your pharmacy in {town}.
          </p>
        </div>

        <Column title="Shop">
          <li><Link href="/shop" className={linkCls}>All products</Link></li>
          <li><Link href="/quote" className={linkCls}>Bulk &amp; hospital orders</Link></li>
          <li><Link href="/news" className={linkCls}>News &amp; offers</Link></li>
          <li>
            <a href={whatsappLink("Hello, I'd like to send a prescription.")} target="_blank" rel="noopener" className={linkCls}>
              Send a prescription
            </a>
          </li>
        </Column>

        <Column title="Help">
          <li><Link href="/track" className={linkCls}>Track your order</Link></li>
          <li><Link href="/account" className={linkCls}>My account</Link></li>
          <li>
            <a href={whatsappLink("Hello, I'd like to speak to a pharmacist.")} target="_blank" rel="noopener" className={linkCls}>
              Talk to a pharmacist
            </a>
          </li>
          <InstallLink className={linkCls} />
        </Column>

        <Column title="Contact" className="col-span-2 sm:col-span-1">
          <li><a href={`tel:${config.phone.replace(/\s/g, "")}`} className={linkCls}>{config.phone}</a></li>
          <li><a href={`mailto:${config.email}`} className={`${linkCls} break-all`}>{config.email}</a></li>
          <li>{config.address}</li>
        </Column>
      </div>

      <div className="container-page relative mt-12 border-t border-white/10 md:mt-16">
        <div className="flex flex-col gap-5 py-6 md:flex-row md:items-center md:justify-between">
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            {pages.map((p) => (
              <Link key={p.href} href={p.href} className={linkCls}>{p.label}</Link>
            ))}
          </nav>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {socials.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener" className={linkCls}>{s.label}</a>
            ))}
          </div>
        </div>
        <StaffDoor className="select-none pb-28 text-sm text-white/45 md:pb-14">
          © {new Date().getFullYear()} {config.name}. Prescription-only medicines are
          dispensed against a valid prescription.
        </StaffDoor>
      </div>
    </footer>
  );
}
