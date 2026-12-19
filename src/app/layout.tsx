import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import { config } from "@/lib/config";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import AnnouncementBar from "@/components/AnnouncementBar";
import SiteChrome from "@/components/SiteChrome";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});
const body = DM_Sans({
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
  themeColor: "#1F6AD2",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        {/* Set the theme before the page paints, so there's no light flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme:dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="flex min-h-screen flex-col">
        <SiteChrome
          top={
            <>
              <AnnouncementBar />
              <Header />
            </>
          }
          bottom={
            <>
              <Footer />
              <WhatsAppFloat />
            </>
          }
        >
          {children}
        </SiteChrome>
      </body>
    </html>
  );
}
