import Link from "next/link";
import { db } from "@/lib/db";

function state(p: { published: boolean; startsAt: Date | null; endsAt: Date | null }) {
  const now = new Date();
  if (!p.published) return { label: "Draft", cls: "tag--muted" };
  if (p.startsAt && p.startsAt > now) return { label: "Scheduled", cls: "tag--warn" };
  if (p.endsAt && p.endsAt < now) return { label: "Ended", cls: "tag--danger" };
  return { label: "Live", cls: "tag--ok" };
}

export default async function AdminNews() {
  const posts = await db.post.findMany({ orderBy: { createdAt: "desc" }, take: 200 });

  return (
    <div className="admin-stack">
      <div className="admin-head">
        <div>
          <h1>News &amp; promos</h1>
          <p>
            Posts appear on the website under “News &amp; offers”. Tick “Show in top banner” to feature a promo on every page.
          </p>
        </div>
        <Link href="/admin/news/new" className="btn btn--primary">New post</Link>
      </div>

      <div className="box box--flush">
        <table className="table table--stack">
          <thead>
            <tr><th>Title</th><th>Type</th><th>Status</th><th>Banner</th><th>Dates</th></tr>
          </thead>
          <tbody>
            {posts.map((p) => {
              const st = state(p);
              return (
                <tr key={p.id}>
                  <td data-label="">
                    <Link href={`/admin/news/${p.id}`} className="cell-title">{p.title}</Link>
                    <div className="cell-sub">{p.summary.slice(0, 80)}</div>
                  </td>
                  <td data-label="Type">
                    <span className={`tag ${p.kind === "PROMO" ? "tag--accent" : ""}`}>
                      {p.kind === "PROMO" ? "Promo" : "News"}
                    </span>
                  </td>
                  <td data-label="Status"><span className={`tag ${st.cls}`}>{st.label}</span></td>
                  <td data-label="Banner">{p.showBanner ? "Yes" : "—"}</td>
                  <td data-label="Dates" className="cell-sub">
                    {p.startsAt || p.endsAt
                      ? `${p.startsAt ? p.startsAt.toLocaleDateString("en-GB") : "…"} to ${p.endsAt ? p.endsAt.toLocaleDateString("en-GB") : "…"}`
                      : "No end date"}
                  </td>
                </tr>
              );
            })}
            {posts.length === 0 && (
              <tr><td data-label="" colSpan={5} className="is-empty">No posts yet. Create your first news item or promo.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
