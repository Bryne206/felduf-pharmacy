import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { createStaff, updateStaff } from "../../actions";
import SubmitButton from "@/components/SubmitButton";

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
        <h1 className="text-3xl font-semibold">Staff</h1>
        <p className="mt-1 text-sm text-muted">
          Everyone signs in with their own email and password. Owners can also manage staff.
          Deactivating someone, changing their role or resetting their password signs them out at once.
        </p>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{ERRORS[error] ?? "Something went wrong."}</p>}
      {saved && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">Saved.</p>}

      <div className="card overflow-hidden">
        <table className="table-admin table-stack w-full">
          <thead>
            <tr><th>Person</th><th>Role</th><th>Active</th><th>Reset password</th><th>Last sign-in</th><th></th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td data-label="">
                  <div className="font-semibold">{u.name}{u.id === me.id && <span className="ml-2 text-xs text-muted">(you)</span>}</div>
                  <div className="text-xs text-muted">{u.email}</div>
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
