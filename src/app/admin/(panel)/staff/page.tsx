import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { createStaff, updateStaff } from "../../actions";
import Link from "next/link";
import SubmitButton from "@/components/SubmitButton";
import Avatar from "@/components/staff/Avatar";
import PasswordInput from "@/components/PasswordInput";

export const metadata = { title: "Staff" };

const ERRORS: Record<string, string> = {
  details: "Please enter a name and a valid email address.",
  weak: "Passwords need at least 10 characters.",
  duplicate: "Someone already has that email address.",
  self: "You can't remove your own owner access or deactivate yourself.",
};

export default async function StaffPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const me = await requireOwner();
  const { error, saved } = await searchParams;
  const users = await db.user.findMany({ orderBy: [{ active: "desc" }, { name: "asc" }] });

  const lastIn = (d: Date | null) => (d ? `Last in ${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : "Never signed in");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Staff</h1>
        <p className="text-sm text-muted">Changing someone&apos;s access or password signs them out at once.</p>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{ERRORS[error] ?? "Something went wrong."}</p>}
      {saved && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">Saved.</p>}

      {/* One row per person. Access settings fold open under each row. */}
      <ul className="card divide-y divide-line">
        {users.map((u) => (
          <li key={u.id}>
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-2.5 [&::-webkit-details-marker]:hidden">
                <Link href={`/admin/staff/${u.id}`} className={`flex min-w-0 flex-1 items-center gap-3 hover:text-brand ${u.active ? "" : "opacity-60"}`}>
                  <Avatar name={u.name} avatarKey={u.avatarKey} className="h-9 w-9 text-xs" />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold">{u.name}</span>
                      {u.id === me.id && <span className="text-xs text-muted">(you)</span>}
                      {u.role === "OWNER" && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">Owner</span>}
                      {!u.active && <span className="rounded-full bg-line px-2 py-0.5 text-[11px] font-semibold text-muted">Inactive</span>}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {u.jobTitle || u.email} · {lastIn(u.lastLoginAt)}
                    </span>
                  </span>
                </Link>
                <span className="btn btn-ghost shrink-0 !px-3 !py-1.5 text-xs">
                  <span className="group-open:hidden">Access</span>
                  <span className="hidden group-open:inline">Close</span>
                </span>
              </summary>
              <form action={updateStaff.bind(null, u.id)} className="grid items-end gap-3 border-t border-line bg-paper/40 px-4 py-3 sm:grid-cols-[9rem_minmax(0,1fr)_auto_auto]">
                <label className="text-xs text-muted">
                  Role
                  <select name="role" defaultValue={u.role} className="input mt-1 !py-1.5">
                    <option value="STAFF">Staff</option>
                    <option value="OWNER">Owner</option>
                  </select>
                </label>
                <label className="text-xs text-muted">
                  New password
                  <PasswordInput name="password" placeholder="Leave blank to keep" autoComplete="new-password" wrapperClassName="mt-1" className="input !py-1.5" />
                </label>
                <label className="flex items-center gap-2 pb-2 text-sm">
                  <input type="checkbox" name="active" defaultChecked={u.active} className="h-4 w-4 accent-brand" /> Active
                </label>
                <SubmitButton className="btn btn-primary !py-1.5">Save</SubmitButton>
              </form>
            </details>
          </li>
        ))}
      </ul>

      <details className="card group" open={error === "details" || error === "weak" || error === "duplicate"}>
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
          Add a staff member
          <span className="text-muted transition group-open:rotate-180" aria-hidden>⌄</span>
        </summary>
        <form action={createStaff} className="space-y-3 border-t border-line px-4 py-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="name">Name</label>
              <input id="name" name="name" required className="input" />
            </div>
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" name="email" type="email" required className="input" />
            </div>
            <div>
              <label className="label" htmlFor="password">Temporary password</label>
              <PasswordInput id="password" name="password" required minLength={10} autoComplete="new-password" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="role">Role</label>
              <select id="role" name="role" defaultValue="STAFF" className="input">
                <option value="STAFF">Staff</option>
                <option value="OWNER">Owner</option>
              </select>
            </div>
          </div>
          <p className="text-xs text-muted">Share the temporary password privately. They can change it under My account.</p>
          <SubmitButton className="btn btn-primary !py-2">Add staff member</SubmitButton>
        </form>
      </details>
    </div>
  );
}
