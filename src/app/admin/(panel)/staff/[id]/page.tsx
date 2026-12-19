import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { saveProfile } from "../../../actions";
import Avatar from "@/components/staff/Avatar";
import ProfileForm from "@/components/staff/ProfileForm";

export const metadata = { title: "Staff profile" };

const when = (d: Date) => d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default async function StaffProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ profile?: string; error?: string }>;
}) {
  const me = await requireOwner();
  const { id } = await params;
  const { profile, error } = await searchParams;
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [u, recent, monthCount] = await Promise.all([
    db.user.findUnique({ where: { id } }),
    db.auditLog.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" }, take: 12 }),
    db.auditLog.count({ where: { userId: id, createdAt: { gte: since } } }),
  ]);
  if (!u) notFound();
  const phoneDigits = u.phone?.replace(/\D/g, "").replace(/^0/, "233");

  return (
    <div className="max-w-4xl space-y-8">
      <Link href="/admin/staff" className="text-sm text-muted hover:text-brand">Back to staff</Link>

      <section className="card flex flex-col gap-6 p-6 sm:flex-row sm:items-center">
        <Avatar name={u.name} avatarKey={u.avatarKey} className="h-28 w-28 text-3xl" />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold">{u.name}</h1>
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">{u.role === "OWNER" ? "Owner" : "Staff"}</span>
            {!u.active && <span className="rounded-full bg-line px-2.5 py-0.5 text-xs font-semibold text-muted">Inactive</span>}
            {u.id === me.id && <span className="text-xs text-muted">(you)</span>}
          </div>
          {u.jobTitle && <p className="text-lg text-muted">{u.jobTitle}</p>}
          <p className="text-sm"><a href={`mailto:${u.email}`} className="hover:text-brand">{u.email}</a>{u.phone && <> · <a href={`tel:${u.phone}`} className="hover:text-brand">{u.phone}</a></>}</p>
          {u.bio && <p className="whitespace-pre-line pt-2 text-sm">{u.bio}</p>}
          {phoneDigits && (
            <div className="flex flex-wrap gap-2 pt-3">
              <a href={`tel:${u.phone}`} className="btn btn-ghost !py-1.5">Call</a>
              <a href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noopener" className="btn btn-ghost !py-1.5">WhatsApp</a>
            </div>
          )}
        </div>
      </section>

      <dl className="grid gap-4 sm:grid-cols-3">
        <div className="card p-4"><dt className="text-xs text-muted">Joined</dt><dd className="mt-1 font-semibold">{u.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</dd></div>
        <div className="card p-4"><dt className="text-xs text-muted">Last sign-in</dt><dd className="mt-1 font-semibold">{u.lastLoginAt ? when(u.lastLoginAt) : "Never"}</dd></div>
        <div className="card p-4"><dt className="text-xs text-muted">Changes in the last 30 days</dt><dd className="mt-1 font-semibold">{monthCount}</dd></div>
      </dl>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-semibold">Recent activity</h2>
          <Link href="/admin/activity" className="text-sm text-brand hover:underline">All activity</Link>
        </div>
        {recent.length === 0 ? (
          <p className="card p-6 text-sm text-muted">Nothing yet.</p>
        ) : (
          <ul className="card divide-y divide-line text-sm">
            {recent.map((r) => (
              <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-2.5">
                <span><span className="font-medium">{r.action}</span>{r.target && <span className="ml-2 font-mono text-xs text-muted">{r.target}</span>}</span>
                <span className="text-xs text-muted">{when(r.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="text-xl font-semibold">Edit profile</h2>
        {profile && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">Profile saved.</p>}
        {error === "name" && <p role="alert" className="text-sm text-red-600">Please enter a name.</p>}
        <ProfileForm
          action={saveProfile.bind(null, u.id)}
          initial={{ name: u.name, avatarKey: u.avatarKey, jobTitle: u.jobTitle, phone: u.phone, bio: u.bio }}
        />
        <p className="text-xs text-muted">Role, access and password are on the <Link href="/admin/staff" className="underline">Staff page</Link>.</p>
      </section>
    </div>
  );
}
