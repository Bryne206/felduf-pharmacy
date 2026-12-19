"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

type Crumb = { label: string; href?: string };

// Back button + breadcrumbs for inner pages (news, offers, products, about).
// "Back" returns to the previous page on this site when there is one,
// otherwise it goes to `fallback` (e.g. someone opened a shared link directly).
export default function BackBar({
  crumbs,
  fallback = "/",
  tone = "default",
  className = "",
}: {
  crumbs: Crumb[];
  fallback?: string;
  tone?: "default" | "light";
  className?: string;
}) {
  const router = useRouter();
  const light = tone === "light";

  function goBack() {
    let sameSite = false;
    try {
      // Moved here inside the site (client navigation), or came by a full page load from our site.
      sameSite =
        sessionStorage.getItem("felduf:navigated") === "1" ||
        (!!document.referrer && new URL(document.referrer).origin === window.location.origin);
    } catch {}
    if (sameSite && window.history.length > 1) router.back();
    else router.push(fallback);
  }

  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 text-sm ${className}`}>
      <button
        type="button"
        onClick={goBack}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-medium transition ${
          light
            ? "border-white/40 text-white hover:bg-white/10"
            : "border-line bg-card text-ink hover:border-brand hover:text-brand"
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 18l-6-6 6-6" />
        </svg>
        Back
      </button>
      <nav aria-label="Breadcrumb" className="min-w-0">
        <ol className={`flex flex-wrap items-center gap-1.5 ${light ? "text-white/75" : "text-muted"}`}>
          {crumbs.map((c, i) => {
            // On phones the current page's own name is dropped (it is the heading just below).
            const last = i === crumbs.length - 1;
            return (
              <li key={i} className={`min-w-0 items-center gap-1.5 ${last && i > 0 ? "hidden sm:flex" : "flex"}`}>
                {i > 0 && <span aria-hidden="true">/</span>}
                {c.href && !last ? (
                  <Link href={c.href} className={light ? "hover:text-white" : "hover:text-brand"}>
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current={last ? "page" : undefined} className={`max-w-[16rem] truncate ${light ? "text-white" : "text-ink"}`}>
                    {c.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}
