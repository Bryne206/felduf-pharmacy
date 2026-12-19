import Link from "next/link";
import { config, whatsappLink } from "@/lib/config";
import InstallLink from "./InstallLink";
import StaffDoor from "./StaffDoor";

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-white/10 bg-ink-fixed text-white/80 dark:bg-[#121419]">
      <div className="container-page grid grid-cols-2 gap-8 py-10 md:grid-cols-4 md:gap-10 md:py-12">
        <div className="col-span-2">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/felduf-logo-full.svg" alt="" className="h-24 w-auto rounded-2xl bg-white p-2" />
            <p className="font-display text-xl font-semibold text-white">{config.name}</p>
          </div>
          <p className="mt-3 max-w-sm text-sm leading-relaxed">
            Genuine medicines and hospital equipment, paid for securely and
            delivered to your door.
          </p>
        </div>
        <div className="text-sm">
          <p className="mb-3 font-semibold text-white">Shop</p>
          <ul className="space-y-2">
            <li><Link href="/shop?kind=MEDICINE" className="hover:text-white">Medicines</Link></li>
            <li><Link href="/shop?kind=EQUIPMENT" className="hover:text-white">Hospital equipment</Link></li>
            <li><Link href="/quote" className="hover:text-white">Bulk &amp; hospital orders</Link></li>
            <li><Link href="/news" className="hover:text-white">News &amp; offers</Link></li>
            <li><Link href="/track" className="hover:text-white">Track your order</Link></li>
            <li><Link href="/account" className="hover:text-white">My account</Link></li>
            <li><Link href="/about" className="hover:text-white">About us</Link></li>
            <InstallLink className="hover:text-white" />
          </ul>
        </div>
        <div className="text-sm">
          <p className="mb-3 font-semibold text-white">Contact</p>
          <ul className="space-y-2">
            <li>{config.phone}</li>
            <li>{config.email}</li>
            <li>{config.address}</li>
            <li>
              <a href={whatsappLink("Hello, I have a question.")} className="hover:text-white" target="_blank" rel="noopener">
                Chat on WhatsApp
              </a>
            </li>
          </ul>
        </div>
      </div>
      <StaffDoor className="select-none border-t border-white/10 px-4 py-5 pb-24 text-center text-xs text-white/50 md:pb-5">
        © {new Date().getFullYear()} {config.name}. Prescription-only medicines are
        dispensed against a valid prescription.
      </StaffDoor>
    </footer>
  );
}
