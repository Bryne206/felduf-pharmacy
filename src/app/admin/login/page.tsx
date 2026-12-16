import { login } from "../actions";

export const metadata = { title: "Admin login", robots: { index: false } };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <div className="login">
      <form action={login} className="box">
        <h1>Admin</h1>
        <div className="field">
          <label className="label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required autoFocus className="input" />
        </div>
        {error && <p role="alert" className="notice notice--danger">Incorrect password.</p>}
        <button className="btn btn--primary btn--block">Sign in</button>
      </form>
    </div>
  );
}
