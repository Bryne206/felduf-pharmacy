import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { createStaff, updateStaff } from "../../actions";
import Link from "next/link";
import SubmitButton from "@/components/SubmitButton";
import Avatar from "@/components/staff/Avatar";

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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Staff</h1>
        <p className="mt-1 text-sm text-muted">
          Everyone signs in with their own email and password. Owners can also manage staff.
          Deactivating someone, changing their role or resetting their password signs them out at once.
        </p>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{ERRORS[error] ?? "Something went wrong."}</p>}
      {saved && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">Saved.</p>}

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Team</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {users.map((u) => (
            <li key={u.id}>
              <Link
                href={`/admin/staff/${u.id}`}
                className={`card flex h-full items-center gap-4 p-4 transition hover:border-brand hover:shadow-md ${u.active ? "" : "opacity-60"}`}
              >
                <Avatar name={u.name} avatarKey={u.avatarKey} className="h-14 w-14 text-lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-semibold">{u.name}</span>
                    {u.role === "OWNER" && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">Owner</span>}
                    {!u.active && <span className="rounded-full bg-line px-2 py-0.5 text-[11px] font-semibold text-muted">Inactive</span>}
                  </div>
                  <div className="truncate text-sm text-muted">{u.jobTitle || (u.role === "OWNER" ? "Owner" : "Staff")}</div>
                  <div className="truncate text-xs text-muted">
                    {u.lastLoginAt ? `Last in ${u.lastLoginAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : "Never signed in"}
                    {u.phone ? ` · ${u.phone}` : ""}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <h2 className="text-xl font-semibold">Access</h2>
      <div className="card overflow-hidden">
        <table className="table-admin table-stack w-full">
          <thead>
            <tr><th>Person</th><th>Role</th><th>Active</th><th>Reset password</th><th>Last sign-in</th><th></th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td data-label="">
                  <Link href={`/admin/staff/${u.id}`} className="flex items-center gap-3 hover:text-brand">
                    <Avatar name={u.name} avatarKey={u.avatarKey} className="h-9 w-9 text-xs" />
                    <span className="min-w-0">
                      <span className="block font-semibold">{u.name}{u.id === me.id && <span className="ml-2 text-xs text-muted">(you)</span>}</span>
                      <span className="block text-xs text-muted">{u.email}</span>
                    </span>
                  </Link>
                </td>
                <td data-label="Role">
                  <select form={`u-${u.id}`} name="role" defaultValue={u.role} className="input !py-1.5">
                    <option value="STAFF">Staff</option>
                    <option value="OWNER">Owner</option>
                  </select>
                </td>
                <td data-label="Active">
                  <input form={`u-${u.id}`} type="checkbox" name="active" defaultChecked={u.active} className="h-5 w-5 accent-brand" aria-label={`${u.name} active`} />
                </td>
                <td data-label="Reset password">
                  <input form={`u-${u.id}`} type="password" name="password" placeholder="Leave blank to keep" autoComplete="new-password" className="input !py-1.5" />
                </td>
                <td data-label="Last sign-in" className="text-sm text-muted">
                  {u.lastLoginAt ? u.lastLoginAt.toLocaleString("en-GB") : "Never"}
                </td>
                <td data-label="">
                  <form id={`u-${u.id}`} action={updateStaff.bind(null, u.id)}>
                    <SubmitButton className="btn btn-ghost !py-1.5">Save</SubmitButton>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form action={createStaff} className="card max-w-xl space-y-4 p-6">
        <h2 className="text-xl font-semibold">Add a staff member</h2>
        <div className="grid gap-4 sm:grid-cols-2">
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
            <input id="password" name="password" type="password" required minLength={10} autoComplete="new-password" className="input" />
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
        <SubmitButton className="btn btn-primary">Add staff member</SubmitButton>
      </form>
    </div>
  );
}
