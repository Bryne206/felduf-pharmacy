import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";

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

  const when = (d: Date) => d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h1 className="text-2xl font-semibold">Activity</h1>
        <p className="text-sm text-muted">Who changed what, newest first</p>
      </div>
      {rows.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted">Nothing recorded yet.</div>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden text-sm">
          {rows.map((r) => {
            const details = r.details ? JSON.stringify(r.details) : "";
            return (
              <li key={r.id} className="grid gap-x-4 px-4 py-2 sm:grid-cols-[8.5rem_12rem_minmax(0,1fr)]">
                <span className="hidden whitespace-nowrap text-muted sm:block">{when(r.createdAt)}</span>
                <span className="hidden truncate sm:block">{r.userEmail}</span>
                <span className="min-w-0">
                  <span className="font-medium">{r.action}</span>
                  {r.target && <span className="ml-2 font-mono text-xs text-muted">{r.target}</span>}
                  {details && <span className="block truncate font-mono text-xs text-muted" title={details}>{details}</span>}
                  <span className="block truncate text-xs text-muted sm:hidden">{r.userEmail} · {when(r.createdAt)}</span>
                </span>
              </li>
            );
          })}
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
