import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { activityTime, describeActivity } from "@/lib/activity";

export const metadata = { title: "Activity" };

const PAGE_SIZE = 100;

export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireOwner();
  const page = Math.max(1, Number.parseInt((await searchParams).page ?? "1", 10) || 1);
  const [rows, total] = await Promise.all([
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    db.auditLog.count(),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const lines = await describeActivity(rows);
  const now = new Date();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h1 className="text-2xl font-semibold">Activity</h1>
        <p className="text-sm text-muted">Who changed what, newest first</p>
      </div>
      {lines.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted">Nothing recorded yet.</div>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden text-sm">
          {lines.map((l) => (
            <li key={l.id} className="flex items-baseline justify-between gap-4 px-4 py-2.5">
              <span className="min-w-0">
                {l.whoId ? (
                  <Link href={`/admin/staff/${l.whoId}`} className="font-semibold hover:text-brand">{l.who}</Link>
                ) : (
                  <span className="font-semibold">{l.who}</span>
                )}{" "}
                {l.href ? <Link href={l.href} className="hover:text-brand hover:underline">{l.text}</Link> : l.text}
              </span>
              <span className="shrink-0 whitespace-nowrap text-xs text-muted">{activityTime(l.createdAt, now)}</span>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <nav className="flex items-center justify-center gap-3 text-sm" aria-label="Pagination">
          {page > 1 && <Link className="btn btn-ghost" href={`/admin/activity?page=${page - 1}`}>Newer</Link>}
          <span className="text-muted">Page {page} of {pages}</span>
          {page < pages && <Link className="btn btn-ghost" href={`/admin/activity?page=${page + 1}`}>Older</Link>}
        </nav>
      )}
    </div>
  );
}
