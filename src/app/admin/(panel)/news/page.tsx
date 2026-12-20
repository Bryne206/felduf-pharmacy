import { requireAdmin } from "@/lib/auth";
import Link from "next/link";
import { db } from "@/lib/db";

function state(p: { published: boolean; startsAt: Date | null; endsAt: Date | null }) {
  const now = new Date();
  if (!p.published) return { label: "Draft", cls: "bg-gray-100 text-gray-600" };
  if (p.startsAt && p.startsAt > now) return { label: "Scheduled", cls: "bg-amber-100 text-amber-800" };
  if (p.endsAt && p.endsAt < now) return { label: "Ended", cls: "bg-red-100 text-red-700" };
  return { label: "Live", cls: "bg-green-100 text-green-800" };
}

export default async function AdminNews() {
  await requireAdmin();
  const posts = await db.post.findMany({ orderBy: { createdAt: "desc" }, take: 200 });

  const dates = (p: { startsAt: Date | null; endsAt: Date | null }) =>
    p.startsAt || p.endsAt
      ? `${p.startsAt ? p.startsAt.toLocaleDateString("en-GB") : "…"} – ${p.endsAt ? p.endsAt.toLocaleDateString("en-GB") : "…"}`
      : "No end date";

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">News &amp; promos</h1>
          <p className="text-sm text-muted">Shown under &ldquo;News &amp; offers&rdquo; on the website.</p>
        </div>
        <Link href="/admin/news/new" className="btn btn-primary shrink-0 !py-2">New post</Link>
      </div>

      {posts.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted">No posts yet. Create your first news item or promo.</div>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {posts.map((p) => {
            const st = state(p);
            return (
              <li key={p.id}>
                <Link
                  href={`/admin/news/${p.id}`}
                  className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-2.5 transition hover:bg-brand-soft/40 sm:grid-cols-[minmax(0,1fr)_auto_10rem]"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold group-hover:text-brand">{p.title}</span>
                    <span className="block truncate text-xs text-muted">
                      <span className="sm:hidden">{dates(p)}</span>
                      <span className="hidden sm:inline">{p.summary.slice(0, 90)}</span>
                    </span>
                  </span>
                  <span className="flex flex-wrap justify-end gap-1">
                    <span className={`badge ${p.kind === "PROMO" ? "bg-accent text-ink-fixed" : "bg-brand-soft text-brand"}`}>
                      {p.kind === "PROMO" ? "Promo" : "News"}
                    </span>
                    <span className={`badge ${st.cls}`}>{st.label}</span>
                    {p.showBanner && <span className="badge border border-line">Banner</span>}
                  </span>
                  <span className="hidden text-right text-xs text-muted sm:block">{dates(p)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
