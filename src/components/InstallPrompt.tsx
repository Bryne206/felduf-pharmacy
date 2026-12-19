"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

// "Install the app" card for customers.
// - Android / Chrome / Edge: uses the browser's own install prompt.
// - iPhone / iPad Safari: Apple has no install prompt, so we show how to do it
//   (Share button, then "Add to Home Screen").
// Hidden once installed, inside the app, in admin, and during checkout.
// "Not now" hides it for 14 days. The footer link can open it again.

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
declare global {
  interface Window { __felBip?: BIPEvent | null }
}

const DISMISS_KEY = "installDismissedAt";
const DISMISS_DAYS = 14;
const QUIET_PATHS = [/^\/admin/, /^\/checkout/, /^\/cart/, /^\/order/];
export const OPEN_INSTALL_EVENT = "felduf:open-install";

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIosSafari() {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  // Other iOS browsers (Chrome, Firefox, in-app browsers) can't add to Home Screen as easily
  const otherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|FBAN|FBAV|Instagram|Line\//.test(ua);
  return ios && !otherBrowser;
}

function recentlyDismissed() {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
    return Date.now() - at < DISMISS_DAYS * 864e5;
  } catch {
    return false;
  }
}

export function useInstallAvailable() {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    const update = () => setAvailable(!isStandalone() && (!!window.__felBip || isIosSafari()));
    update();
    window.addEventListener("felduf:bip", update);
    window.addEventListener("appinstalled", update);
    return () => {
      window.removeEventListener("felduf:bip", update);
      window.removeEventListener("appinstalled", update);
    };
  }, []);
  return available;
}

export default function InstallPrompt() {
  const pathname = usePathname();
  const [mode, setMode] = useState<"hidden" | "android" | "ios">("hidden");

  useEffect(() => {
    if (isStandalone()) return;

    const decide = (force: boolean) => {
      if (!force && recentlyDismissed()) return;
      if (window.__felBip) setMode("android");
      else if (isIosSafari()) setMode("ios");
    };

    decide(false);
    const onBip = () => decide(false);
    const onOpen = () => decide(true);
    const onInstalled = () => setMode("hidden");
    window.addEventListener("felduf:bip", onBip);
    window.addEventListener(OPEN_INSTALL_EVENT, onOpen);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("felduf:bip", onBip);
      window.removeEventListener(OPEN_INSTALL_EVENT, onOpen);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (mode === "hidden" || QUIET_PATHS.some((re) => re.test(pathname))) return null;

  const dismiss = () => {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch {}
    setMode("hidden");
  };

  const install = async () => {
    const e = window.__felBip;
    if (!e) return;
    await e.prompt();
    const { outcome } = await e.userChoice;
    window.__felBip = null; // the browser only lets us use it once
    if (outcome !== "accepted") dismiss();
    else setMode("hidden");
  };

  return (
    <div
      role="dialog"
      aria-label="Install the Felduf Pharmacy app"
      className="card fixed bottom-3 left-3 right-[4.5rem] z-50 flex items-start gap-3 p-3.5 sm:bottom-5 sm:left-5 sm:right-auto sm:max-w-sm"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/app/icon-192.png" alt="" className="h-12 w-12 shrink-0 rounded-xl border border-line" />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold text-ink">Get the Felduf app</p>
        {mode === "android" ? (
          <>
            <p className="mt-0.5 text-muted">Shop and track your orders straight from your home screen.</p>
            <div className="mt-2.5 flex gap-2">
              <button type="button" onClick={install} className="btn btn-primary px-4 py-1.5">Install</button>
              <button type="button" onClick={dismiss} className="btn btn-ghost px-4 py-1.5">Not now</button>
            </div>
          </>
        ) : (
          <>
            <p className="mt-0.5 text-muted">
              Tap <ShareIcon /> <span className="font-medium text-ink">Share</span> in Safari, then{" "}
              <span className="font-medium text-ink">Add to Home Screen</span>.
            </p>
            <button type="button" onClick={dismiss} className="btn btn-ghost mt-2.5 px-4 py-1.5">Got it</button>
          </>
        )}
      </div>
      <button type="button" onClick={dismiss} aria-label="Close" className="-m-1 p-1 text-muted hover:text-ink">
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 5l10 10M15 5L5 15" /></svg>
      </button>
    </div>
  );
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className="inline h-4 w-4 -translate-y-px text-brand" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 2.5v10M6.5 6 10 2.5 13.5 6" />
      <path d="M6 9H4.5v8.5h11V9H14" />
    </svg>
  );
}
