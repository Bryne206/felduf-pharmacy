import { requireAdmin } from "@/lib/auth";
import { changeOwnPassword, signOutEverywhere } from "../../actions";
import SubmitButton from "@/components/SubmitButton";

export const metadata = { title: "My account" };

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const me = await requireAdmin();
  const { error, saved } = await searchParams;
  return (
    <div className="max-w-xl space-y-8">
      <div>
        <h1 className="text-3xl font-semibold">My account</h1>
        <p className="mt-1 text-sm text-muted">{me.name} · {me.email} · {me.role === "OWNER" ? "Owner" : "Staff"}</p>
      </div>

      <form action={changeOwnPassword} className="card space-y-4 p-6">
        <h2 className="text-xl font-semibold">Change password</h2>
        <div>
          <label className="label" htmlFor="current">Current password</label>
          <input id="current" name="current" type="password" required autoComplete="current-password" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="next">New password (10+ characters)</label>
          <input id="next" name="next" type="password" required minLength={10} autoComplete="new-password" className="input" />
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error === "current" ? "Your current password is wrong." : "Please choose a password of at least 10 characters."}
          </p>
        )}
        {saved && <p role="status" className="text-sm text-green-700">Password changed. Other devices have been signed out.</p>}
        <SubmitButton className="btn btn-primary">Change password</SubmitButton>
      </form>

      <form action={signOutEverywhere} className="card space-y-3 p-6">
        <h2 className="text-xl font-semibold">Sign out everywhere</h2>
        <p className="text-sm text-muted">Use this if you signed in on a shared computer or lost a phone.</p>
        <SubmitButton className="btn btn-ghost" confirm="Sign out on every device, including this one?">Sign out on all devices</SubmitButton>
      </form>
    </div>
  );
}
