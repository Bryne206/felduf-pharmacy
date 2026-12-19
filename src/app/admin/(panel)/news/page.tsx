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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">News &amp; promos</h1>
          <p className="text-sm text-muted">
            Posts appear on the website under “News &amp; offers”. Tick “Show in top banner” to feature a promo on every page.
          </p>
        </div>
        <Link href="/admin/news/new" className="btn btn-primary">+ New post</Link>
      </div>

      <div className="card overflow-hidden">
        <table className="table-admin table-stack w-full">
          <thead>
            <tr><th>Title</th><th>Type</th><th>Status</th><th>Banner</th><th>Dates</th></tr>
          </thead>
          <tbody>
            {posts.map((p) => {
              const st = state(p);
              return (
                <tr key={p.id}>
                  <td data-label="">
                    <Link href={`/admin/news/${p.id}`} className="font-semibold text-brand hover:underline">{p.title}</Link>
                    <div className="text-xs text-muted">{p.summary.slice(0, 80)}</div>
                  </td>
                  <td data-label="Type">
                    <span className={`badge ${p.kind === "PROMO" ? "bg-accent text-ink-fixed" : "bg-brand-soft text-brand"}`}>
                      {p.kind === "PROMO" ? "Promo" : "News"}
                    </span>
                  </td>
                  <td data-label="Status"><span className={`badge ${st.cls}`}>{st.label}</span></td>
                  <td data-label="Banner">{p.showBanner ? "Yes" : "—"}</td>
                  <td data-label="Dates" className="text-xs text-muted">
                    {p.startsAt || p.endsAt
                      ? `${p.startsAt ? p.startsAt.toLocaleDateString("en-GB") : "…"} → ${p.endsAt ? p.endsAt.toLocaleDateString("en-GB") : "…"}`
                      : "No end date"}
                  </td>
                </tr>
              );
            })}
            {posts.length === 0 && (
              <tr><td data-label="" colSpan={5} className="py-10 text-center text-muted">No posts yet. Create your first news item or promo.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
