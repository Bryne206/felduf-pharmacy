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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Activity</h1>
        <p className="mt-1 text-sm text-muted">Who changed what in the admin area, newest first.</p>
      </div>
      <div className="card overflow-hidden">
        <table className="table-admin table-stack w-full text-sm">
          <thead><tr><th>When</th><th>Who</th><th>Action</th><th>On</th><th>Details</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td data-label="When" className="whitespace-nowrap text-muted">{r.createdAt.toLocaleString("en-GB")}</td>
                <td data-label="Who">{r.userEmail}</td>
                <td data-label="Action" className="font-medium">{r.action}</td>
                <td data-label="On" className="font-mono text-xs">{r.target ?? ""}</td>
                <td data-label="Details" className="font-mono text-xs text-muted">{r.details ? JSON.stringify(r.details) : ""}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td data-label="" colSpan={5} className="py-10 text-center text-muted">Nothing recorded yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <nav className="flex items-center justify-center gap-3 text-sm" aria-label="Pagination">
          {page > 1 && <Link className="btn btn-ghost" href={`/admin/activity?page=${page - 1}`}>← Newer</Link>}
          <span className="text-muted">Page {page} of {pages}</span>
          {page < pages && <Link className="btn btn-ghost" href={`/admin/activity?page=${page + 1}`}>Older →</Link>}
        </nav>
      )}
    </div>
  );
}
