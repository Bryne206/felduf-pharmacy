import Link from "next/link";
import { config, whatsappLink } from "@/lib/config";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap site-footer__grid">
        <div className="site-footer__about">
          <div className="site-footer__brand">
            <span className="site-footer__logo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/felduf-mark.svg" alt="" />
            </span>
            <p className="site-footer__name">{config.name}</p>
          </div>
          <p>
            Genuine medicines and hospital equipment, paid for securely and
            delivered to your door.
          </p>
        </div>
        <div>
          <h3>Shop</h3>
          <ul>
            <li><Link href="/shop?kind=MEDICINE">Medicines</Link></li>
            <li><Link href="/shop?kind=EQUIPMENT">Hospital equipment</Link></li>
            <li><Link href="/quote">Bulk &amp; hospital orders</Link></li>
            <li><Link href="/news">News &amp; offers</Link></li>
            <li><Link href="/track">Track your order</Link></li>
          </ul>
        </div>
        <div>
          <h3>Contact</h3>
          <ul>
            <li>{config.phone}</li>
            <li>{config.email}</li>
            <li>{config.address}</li>
            <li>
              <a href={whatsappLink("Hello, I have a question.")} target="_blank" rel="noopener">
                Chat on WhatsApp
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="site-footer__legal">
        © {new Date().getFullYear()} {config.name}. Prescription-only medicines are
        dispensed against a valid prescription.
      </div>
    </footer>
  );
}
