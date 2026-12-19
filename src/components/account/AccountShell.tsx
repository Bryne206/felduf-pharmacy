import type { CustomerUser } from "@/lib/customerAuth";
import { signOut } from "@/app/account/actions";
import Avatar from "@/components/staff/Avatar";
import SubmitButton from "@/components/SubmitButton";
import AccountTabs from "./AccountTabs";

// Shared top of every signed-in account page: who you are, the tabs, sign out.
export default function AccountShell({ me, children }: { me: CustomerUser; children: React.ReactNode }) {
  return (
    <div className="container-page max-w-4xl py-8 sm:py-10">
      <div className="flex items-center gap-3">
        <Avatar name={me.name} avatarKey={me.avatarKey} className="h-12 w-12 text-base" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-semibold sm:text-2xl">{me.name}</h1>
          <p className="truncate text-sm text-muted">{me.email}</p>
        </div>
        <form action={signOut}>
          <SubmitButton className="btn btn-ghost !px-3 text-sm">Sign out</SubmitButton>
        </form>
      </div>
      <div className="mt-5 border-b border-line">
        <AccountTabs />
      </div>
      <div className="mt-6">{children}</div>
    </div>
  );
}
