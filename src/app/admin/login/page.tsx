import SubmitButton from "@/components/SubmitButton";
import { login } from "../actions";
import LockedLogin from "@/components/LockedLogin";
import { lockedSeconds } from "@/lib/ratelimit";

export const metadata = { title: "Admin login", robots: { index: false } };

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
        <LockedLogin seconds={locked} />
      </div>
    );
  }
  return (
    <div className="container-page grid min-h-[60vh] max-w-md place-items-center py-16">
      <form action={login} className="card w-full space-y-4 p-8">
        <h1 className="text-3xl font-semibold">Admin</h1>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required autoFocus className="input" />
        </div>
        {error && <p role="alert" className="text-sm text-red-600">
            {error === "locked" ? "Too many attempts. Please wait 15 minutes and try again." : "Incorrect password."}
          </p>}
        <SubmitButton className="btn btn-primary w-full">Sign in</SubmitButton>
      </form>
    </div>
  );
}
