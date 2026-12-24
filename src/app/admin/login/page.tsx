import SubmitButton from "@/components/SubmitButton";
import { login, setupOwner } from "../actions";
import LockedLogin from "@/components/LockedLogin";
import { lockedSeconds } from "@/lib/ratelimit";
import { db } from "@/lib/db";
import Link from "next/link";
import PasswordInput from "@/components/PasswordInput";

function BackLink() {
  return (
    <Link href="/" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-brand">
      Back to website
    </Link>
  );
}

export const metadata = { title: "Admin login", robots: { index: false } };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  "1": "Incorrect email or password.",
  locked: "Too many attempts. Please wait 15 minutes and try again.",
  away: "You were signed out to keep the admin safe. Please sign in again.",
  setup: "The setup password is wrong. It is the ADMIN_PASSWORD in your Vercel environment variables.",
  details: "Please enter your name and a valid email address.",
  weak: "Please choose a password of at least 10 characters.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const locked = await lockedSeconds("login", 8);
  if (locked > 0) {
    return (
      <div className="container-page grid min-h-[60vh] max-w-md place-items-center py-16">
        <div className="w-full">
          <BackLink />
          <LockedLogin seconds={locked} />
        </div>
      </div>
    );
  }

  const message = error ? ERRORS[error] ?? ERRORS["1"] : null;
  const firstRun = (await db.user.count()) === 0;

  if (firstRun) {
    return (
      <div className="container-page grid min-h-[60vh] max-w-md place-items-center py-16">
        <div className="w-full">
        <BackLink />
        <form action={setupOwner} className="card w-full space-y-4 p-8">
          <h1 className="text-3xl font-semibold">Create the owner account</h1>
          <p className="text-sm text-muted">
            The admin now uses personal accounts. Create yours once, then add staff from the
            Staff page. To prove it&apos;s you, enter the current shared admin password.
          </p>
          <div>
            <label className="label" htmlFor="name">Your name</label>
            <input id="name" name="name" required autoComplete="name" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required autoComplete="email" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="password">New password (10+ characters)</label>
            <PasswordInput id="password" name="password" required minLength={10} autoComplete="new-password" className="input" />
          </div>
          <div>
            <label className="label" htmlFor="setupPassword">Current shared admin password</label>
            <PasswordInput id="setupPassword" name="setupPassword" required autoComplete="off" className="input" />
          </div>
          {message && <p role="alert" className="text-sm text-red-600">{message}</p>}
          <SubmitButton className="btn btn-primary w-full">Create account and sign in</SubmitButton>
        </form>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page grid min-h-[60vh] max-w-md place-items-center py-16">
      <div className="w-full">
      <BackLink />
      <form action={login} className="card w-full space-y-4 p-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/felduf-logo.webp" alt="Felduf Pharmacy" className="mx-auto mb-2 h-24 w-auto" />
        <h1 className="text-3xl font-semibold">Admin</h1>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoFocus autoComplete="username" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <PasswordInput id="password" name="password" required autoComplete="current-password" className="input" />
        </div>
        {message && <p role="alert" className="text-sm text-red-600">{message}</p>}
        <SubmitButton className="btn btn-primary w-full">Sign in</SubmitButton>
        <p className="text-xs text-muted">Forgot your password? Ask the owner to reset it from the Staff page.</p>
      </form>
      </div>
    </div>
  );
}
