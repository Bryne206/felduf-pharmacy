import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { changeOwnPassword, saveProfile, signOutEverywhere } from "../../actions";
import ProfileForm from "@/components/staff/ProfileForm";
import SubmitButton from "@/components/SubmitButton";
import PasswordInput from "@/components/PasswordInput";

export const metadata = { title: "My account" };

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string; profile?: string }>;
}) {
  const me = await requireAdmin();
  const { error, saved, profile } = await searchParams;
  const user = await db.user.findUniqueOrThrow({ where: { id: me.id } });
  return (
    <div className="max-w-xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">My account</h1>
        <p className="mt-1 text-sm text-muted">{me.name} · {me.email} · {me.role === "OWNER" ? "Owner" : "Staff"}</p>
      </div>

      <section className="card space-y-4 p-4 sm:p-5">
        <div>
          <h2 className="text-base font-semibold">Profile</h2>
          <p className="mt-1 text-sm text-muted">Only staff can see this. The owner sees it on the Staff page.</p>
        </div>
        {profile && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">Profile saved.</p>}
        {error === "name" && <p role="alert" className="text-sm text-red-600">Please enter your name.</p>}
        <ProfileForm
          action={saveProfile.bind(null, me.id)}
          initial={{ name: user.name, avatarKey: user.avatarKey, jobTitle: user.jobTitle, phone: user.phone, bio: user.bio }}
        />
      </section>

      <form action={changeOwnPassword} className="card space-y-4 p-4 sm:p-5">
        <h2 className="text-base font-semibold">Change password</h2>
        <div>
          <label className="label" htmlFor="current">Current password</label>
          <PasswordInput id="current" name="current" required autoComplete="current-password" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="next">New password (10+ characters)</label>
          <PasswordInput id="next" name="next" required minLength={10} autoComplete="new-password" className="input" />
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error === "current" ? "Your current password is wrong." : "Please choose a password of at least 10 characters."}
          </p>
        )}
        {saved && <p role="status" className="text-sm text-green-700">Password changed. Other devices have been signed out.</p>}
        <SubmitButton className="btn btn-primary">Change password</SubmitButton>
      </form>

      <form action={signOutEverywhere} className="card space-y-3 p-4 sm:p-5">
        <h2 className="text-base font-semibold">Sign out everywhere</h2>
        <p className="text-sm text-muted">Use this if you signed in on a shared computer or lost a phone.</p>
        <SubmitButton className="btn btn-ghost" confirm="Sign out on every device, including this one?">Sign out on all devices</SubmitButton>
      </form>
    </div>
  );
}
