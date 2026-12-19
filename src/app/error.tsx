"use client";

import Link from "next/link";
import { useEffect } from "react";

// Shown instead of Next's bare "Application error" screen. If the browser is
// holding files from an older deployment (common right after an update, or
// when coming back from Paystack), one fresh reload fixes it.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
    const stale = /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module|Failed to find Server Action/i.test(
      `${error.name} ${error.message}`,
    );
    if (stale && !sessionStorage.getItem("reloaded-once")) {
      sessionStorage.setItem("reloaded-once", "1");
      window.location.reload();
    }
  }, [error]);

  return (
    <div className="container-page grid min-h-[50vh] place-items-center py-16">
      <div className="card max-w-md space-y-4 p-8 text-center">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="text-muted">Please try again. Your cart is safe.</p>
        <div className="flex justify-center gap-3">
          <button onClick={() => { sessionStorage.removeItem("reloaded-once"); reset(); }} className="btn btn-primary">Try again</button>
          <Link href="/" className="btn btn-ghost">Go home</Link>
        </div>
      </div>
    </div>
  );
}
