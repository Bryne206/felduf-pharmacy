import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { activityTime, describeActivity } from "@/lib/activity";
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
  const lines = await describeActivity(recent);
  const now = new Date();
  const phoneDigits = u.phone?.replace(/\D/g, "").replace(/^0/, "233");

  return (
    <div className="max-w-4xl space-y-5">
      <Link href="/admin/staff" className="text-sm text-muted hover:text-brand">Back to staff</Link>

      <section className="card space-y-3 p-4 sm:p-5">
        <div className="flex items-center gap-3 sm:gap-4">
          <Avatar name={u.name} avatarKey={u.avatarKey} className="h-14 w-14 shrink-0 text-lg sm:h-20 sm:w-20 sm:text-2xl" />
          <div className="min-w-0 flex-1">
            <h1 className="break-words text-xl font-semibold leading-tight sm:text-2xl">{u.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">{u.role === "OWNER" ? "Owner" : "Staff"}</span>
              {!u.active && <span className="rounded-full bg-line px-2 py-0.5 text-xs font-semibold text-muted">Inactive</span>}
              {u.id === me.id && <span className="text-xs text-muted">(you)</span>}
              {u.jobTitle && <span className="text-sm text-muted">{u.jobTitle}</span>}
            </div>
          </div>
        </div>
        <p className="break-words text-sm">
          <a href={`mailto:${u.email}`} className="hover:text-brand">{u.email}</a>
          {u.phone && <> · <a href={`tel:${u.phone}`} className="hover:text-brand">{u.phone}</a></>}
        </p>
        {u.bio && <p className="whitespace-pre-line text-sm">{u.bio}</p>}
        {phoneDigits && (
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <a href={`tel:${u.phone}`} className="btn btn-ghost !py-2">Call</a>
            <a href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noopener" className="btn btn-whatsapp !py-2">WhatsApp</a>
          </div>
        )}
      </section>

      <p className="text-sm text-muted">
        Joined <span className="text-ink">{u.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
        {" · "}Last sign-in <span className="text-ink">{u.lastLoginAt ? when(u.lastLoginAt) : "never"}</span>
        {" · "}<span className="text-ink">{monthCount}</span> change{monthCount === 1 ? "" : "s"} in 30 days
      </p>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-semibold">Recent activity</h2>
          <Link href="/admin/activity" className="text-sm text-brand hover:underline">All activity</Link>
        </div>
        {recent.length === 0 ? (
          <p className="card p-4 sm:p-5 text-sm text-muted">Nothing yet.</p>
        ) : (
          <ul className="card divide-y divide-line text-sm">
            {lines.map((l) => (
              <li key={l.id} className="flex items-baseline justify-between gap-3 px-4 py-2.5">
                <span className="min-w-0 first-letter:uppercase">
                  {l.href ? <Link href={l.href} className="hover:text-brand hover:underline">{l.text}</Link> : l.text}
                </span>
                <span className="shrink-0 whitespace-nowrap text-xs text-muted">{activityTime(l.createdAt, now)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card space-y-4 p-4 sm:p-5">
        <h2 className="text-base font-semibold">Edit profile</h2>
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
