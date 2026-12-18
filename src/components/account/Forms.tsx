"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  changePassword,
  register,
  requestReset,
  resetPassword,
  saveDetails,
  signIn,
  type AccountState,
} from "@/app/account/actions";
import Spinner from "../Spinner";

function Notice({ state }: { state: AccountState }) {
  if (state.error) return <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>;
  if (state.ok) return <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{state.ok}</p>;
  return null;
}

function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button className="btn btn-primary w-full" disabled={pending}>
      {pending && <Spinner />}
      {children}
    </button>
  );
}

export function SignInForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(signIn, {});
  const v = state.values ?? {};
  return (
    <form key={state.attempt ?? 0} action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" defaultValue={v.email} className="input" />
      </div>
      <div>
        <div className="flex items-baseline justify-between">
          <label className="label" htmlFor="password">Password</label>
          <Link href="/account/forgot" className="text-xs text-brand hover:underline">Forgot password?</Link>
        </div>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="input" />
      </div>
      <Notice state={state} />
      <Submit pending={pending}>{pending ? "Signing in…" : "Sign in"}</Submit>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(register, {});
  const v = state.values ?? {};
  return (
    <form key={state.attempt ?? 0} action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <div>
        <label className="label" htmlFor="name">Full name</label>
        <input id="name" name="name" required autoComplete="name" defaultValue={v.name} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" defaultValue={v.email} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="phone">Phone (for delivery)</label>
        <input id="phone" name="phone" type="tel" required autoComplete="tel" placeholder="024 000 0000" defaultValue={v.phone} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password">Password (10+ characters)</label>
        <input id="password" name="password" type="password" required minLength={10} autoComplete="new-password" className="input" />
      </div>
      <Notice state={state} />
      <Submit pending={pending}>{pending ? "Creating account…" : "Create account"}</Submit>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState<AccountState, FormData>(requestReset, {});
  if (state.ok) return <Notice state={state} />;
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" />
      </div>
      <Notice state={state} />
      <Submit pending={pending}>{pending ? "Sending…" : "Send reset link"}</Submit>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(resetPassword, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <div>
        <label className="label" htmlFor="password">New password (10+ characters)</label>
        <input id="password" name="password" type="password" required minLength={10} autoComplete="new-password" className="input" />
      </div>
      <Notice state={state} />
      <Submit pending={pending}>{pending ? "Saving…" : "Save new password"}</Submit>
    </form>
  );
}

export function DetailsForm({
  initial,
  zones,
}: {
  initial: { name: string; phone: string; address: string; zoneId: string };
  zones: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState<AccountState, FormData>(saveDetails, {});
  const v = { ...initial, ...(state.values ?? {}) };
  return (
    <form key={state.attempt ?? 0} action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <input id="name" name="name" required defaultValue={v.name} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone</label>
          <input id="phone" name="phone" type="tel" required defaultValue={v.phone} className="input" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="zoneId">Usual delivery area</label>
        <select id="zoneId" name="zoneId" defaultValue={v.zoneId} className="input">
          <option value="">Choose at checkout</option>
          {zones.map((z) => (
            <option key={z.id} value={z.id}>{z.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="address">Delivery address and landmark</label>
        <textarea id="address" name="address" rows={3} defaultValue={v.address} className="input" placeholder="House number, street, nearest landmark" />
      </div>
      <Notice state={state} />
      <button className="btn btn-primary" disabled={pending}>
        {pending && <Spinner />}
        Save details
      </button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<AccountState, FormData>(changePassword, {});
  return (
    <form key={state.attempt ?? 0} action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="current">Current password</label>
          <input id="current" name="current" type="password" required autoComplete="current-password" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="next">New password</label>
          <input id="next" name="next" type="password" required minLength={10} autoComplete="new-password" className="input" />
        </div>
      </div>
      <Notice state={state} />
      <button className="btn btn-ghost" disabled={pending}>
        {pending && <Spinner />}
        Change password
      </button>
    </form>
  );
}
