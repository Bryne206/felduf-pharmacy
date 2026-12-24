"use client";

import { useEffect } from "react";

const ACTIVE_KEY = "felduf:admin-active"; // last activity, shared by all admin tabs
const CHECK_MS = 15_000;
const RENEW_MS = 60_000;

const post = (what: "stay" | "end") => fetch(`/admin/session?do=${what}`, { method: "POST", keepalive: true });

// Keeps staff signed in while they are using the admin, and signs them out when
// they close it or leave it alone. The server enforces both through the short
// life of the session cookie; this only tells it what is happening.
export default function AdminSession({ idleSeconds }: { idleSeconds: number }) {
  useEffect(() => {
    let lastActive = Date.now();
    let lastRenew = 0;
    let lastShared = 0;
    let ended = false;

    const latest = () => {
      try {
        return Math.max(lastActive, Number(localStorage.getItem(ACTIVE_KEY)) || 0);
      } catch {
        return lastActive;
      }
    };
    const isIdle = () => Date.now() - latest() >= idleSeconds * 1000;

    const toLogin = () => {
      ended = true;
      window.location.replace("/admin/login?error=away");
    };
    const end = () => {
      if (ended) return;
      ended = true;
      // Hide what was on screen straight away, then sign out.
      document.documentElement.style.visibility = "hidden";
      post("end").catch(() => {}).finally(toLogin);
    };
    const renew = () => {
      if (ended) return;
      lastRenew = Date.now();
      post("stay").then((r) => { if (r.status === 401 && !ended) toLogin(); }).catch(() => {});
    };

    const check = () => {
      if (ended) return;
      if (isIdle()) end();
      else if (latest() > lastRenew && Date.now() - lastRenew >= RENEW_MS) renew();
    };
    const onActive = () => {
      // Coming back after too long must not count as activity.
      if (ended) return;
      if (isIdle()) return end();
      lastActive = Date.now();
      if (lastActive - lastShared > 2000) {
        lastShared = lastActive;
        try { localStorage.setItem(ACTIVE_KEY, String(lastActive)); } catch {}
      }
      if (lastActive - lastRenew >= RENEW_MS) renew();
    };

    // Closing one admin tab must not sign out another that is still open.
    const channel = "BroadcastChannel" in window ? new BroadcastChannel("felduf-admin") : null;
    let rejoin: ReturnType<typeof setTimeout> | undefined;
    if (channel) {
      channel.onmessage = () => {
        clearTimeout(rejoin);
        rejoin = setTimeout(() => { if (!isIdle()) renew(); }, 2000);
      };
    }
    const leave = () => {
      if (ended) return;
      navigator.sendBeacon("/admin/session?do=leave");
      channel?.postMessage("left");
    };
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) window.location.reload(); };

    onActive();
    // Once more shortly after a reload, in case the old page's goodbye arrived last.
    const again = setTimeout(renew, 4000);
    const timer = setInterval(check, CHECK_MS);
    const events = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, onActive, { passive: true, capture: true }));
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", onShow);
    return () => {
      leave(); // moved from the admin to the shop without a page load
      clearTimeout(again);
      clearTimeout(rejoin);
      clearInterval(timer);
      events.forEach((e) => window.removeEventListener(e, onActive, { capture: true }));
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("pageshow", onShow);
      channel?.close();
    };
  }, [idleSeconds]);

  return null;
}
