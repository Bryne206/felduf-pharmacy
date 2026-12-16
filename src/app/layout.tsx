import type { Metadata, Viewport } from "next";
import { Source_Sans_3, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import "../styles/components.css";
import "../styles/store.css";
import "../styles/admin.css";
import { config } from "@/lib/config";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import AnnouncementBar from "@/components/AnnouncementBar";

// Fonts: a serif for headings and a plain sans for everything else.
// To change them, swap the two names here and keep the "variable" lines.
const display = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});
const body = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(config.siteUrl),
  title: {
    default: `${config.name} – Medicines & Medical Equipment`,
    template: `%s | ${config.name}`,
  },
  description:
    "Order genuine medicines and hospital equipment online. Pay securely and get it delivered to your door.",
};

export const viewport: Viewport = {
  themeColor: "rgb(31, 106, 210)",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <AnnouncementBar />
        <Header />
        <main>{children}</main>
        <Footer />
        <WhatsAppFloat />
      </body>
    </html>
  );
}
