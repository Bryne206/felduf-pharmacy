import Link from "next/link";
import { config, whatsappLink } from "@/lib/config";
import InstallLink from "./InstallLink";
import StaffDoor from "./StaffDoor";

const linkCls = "transition hover:text-white";

// Kept short on purpose: the header already links to Shop, News, quotes,
// prescriptions and the pharmacist, so the footer only has what people
// look for at the bottom of a page: help with an order and how to reach us.
function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-base font-semibold text-white">{title}</p>
      <ul className="mt-4 space-y-3">{children}</ul>
    </div>
  );
}

export default function Footer() {
  const town = config.address.split(",")[0];
  const socials = [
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

      <div className="container-page relative grid grid-cols-2 gap-x-6 gap-y-10 pt-12 md:grid-cols-[1.6fr_1fr_1.2fr] md:pt-14">
        <div className="col-span-2 md:col-span-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/felduf-logo-sm.webp" alt={config.name} width={275} height={240} loading="lazy" className="h-16 w-auto" />
          <p className="mt-4 max-w-xs font-display text-2xl leading-snug text-white">
            Your pharmacy in <span className="whitespace-nowrap">{town}.</span>
          </p>
        </div>

        <Column title="Help">
          <li><Link href="/track" className={linkCls}>Track your order</Link></li>
          <li><Link href="/about" className={linkCls}>About us</Link></li>
          <InstallLink className={linkCls} />
        </Column>

        <Column title="Contact">
          <li><a href={`tel:${config.phone.replace(/\s/g, "")}`} className={linkCls}>{config.phone}</a></li>
          <li><a href={`mailto:${config.email}`} className={`${linkCls} break-all`}>{config.email}</a></li>
          <li>{config.address}</li>
          <li className="flex flex-wrap gap-x-4 gap-y-1">
            <a href={whatsappLink("Hello, I have a question.")} target="_blank" rel="noopener" className={linkCls}>WhatsApp</a>
            {socials.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener" className={linkCls}>{s.label}</a>
            ))}
          </li>
        </Column>
      </div>

      <div className="container-page relative mt-10 border-t border-white/10 md:mt-12">
        <StaffDoor className="select-none pb-28 pt-5 text-sm text-white/45 md:pb-10">
          © {new Date().getFullYear()} {config.name}. Prescription-only medicines are
          dispensed against a valid prescription.
        </StaffDoor>
      </div>
    </footer>
  );
}
