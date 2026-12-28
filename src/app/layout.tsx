import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import { config } from "@/lib/config";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import AnnouncementBar from "@/components/AnnouncementBar";
import SiteChrome from "@/components/SiteChrome";
import InstallPrompt from "@/components/InstallPrompt";
import ServiceWorker from "@/components/ServiceWorker";
import AppSplash, { splashHeadScript } from "@/components/AppSplash";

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
    "Order genuine medicines and hospital equipment online. Pay with mobile money or card and we deliver.",
  applicationName: config.name,
  // Google Search Console ownership check (HTML tag method).
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
  appleWebApp: {
    capable: true,
    title: "Felduf",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Phones stay at one size: no pinch, double-tap or tap-a-field zoom.
  // iPhones ignore these two for pinching, so globals.css (touch-action) and
  // the gesturestart script below cover them.
  maximumScale: 1,
  userScalable: false,
  themeColor: "#1F6AD2",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        {/* Light unless the shopper switched to dark (felduf-theme). The old
            "theme" key and the phone's dark setting are ignored on purpose. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('felduf-theme');if(t==='dark'){document.documentElement.classList.add('dark')}}catch(e){}})();`,
          }}
        />
        {/* iPhone Safari: block pinch zoom (gesturestart only exists there). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `if(navigator.maxTouchPoints>0){document.addEventListener('gesturestart',function(e){e.preventDefault()},{passive:false})}`,
          }}
        />
        {/* Show the white launch screen when opened from the home-screen icon. */}
        <script dangerouslySetInnerHTML={{ __html: splashHeadScript }} />
        <link rel="preload" as="image" href="/icons/app/icon-512.png" />
        {/* Keep the browser's install offer if it arrives before the page has loaded. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__felBip=e;window.dispatchEvent(new Event('felduf:bip'))});window.addEventListener('appinstalled',function(){window.__felBip=null});`,
          }}
        />
      </head>
      <body className="flex min-h-screen flex-col">
        <AppSplash />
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
              <InstallPrompt />
            </>
          }
        >
          {children}
        </SiteChrome>
        <ServiceWorker />
      </body>
    </html>
  );
}
