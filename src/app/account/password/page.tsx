import { requireCustomer } from "@/lib/customerAuth";
import AccountShell from "@/components/account/AccountShell";
import { PasswordForm } from "@/components/account/Forms";

export const metadata = { title: "Change password", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PasswordPage() {
  const me = await requireCustomer("/account/password");
  return (
    <AccountShell me={me}>
      <section className="card p-5 sm:p-6">
        <h2 className="font-semibold">Change password</h2>
        <p className="mt-0.5 text-sm text-muted">Changing it signs you out on your other devices.</p>
        <div className="mt-4"><PasswordForm /></div>
      </section>
    </AccountShell>
  );
}
