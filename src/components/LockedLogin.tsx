"use client";

import { useEffect, useState } from "react";
import PasswordInput from "@/components/PasswordInput";

// Shown instead of the login form while a visitor is locked out.
// Counts down, keeps everything disabled, then reopens the login page by itself.
export default function LockedLogin({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    const end = Date.now() + seconds * 1000;
    const timer = setInterval(() => {
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        clearInterval(timer);
        window.location.replace("/admin/login");
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [seconds]);

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  return (
    <div className="card w-full space-y-4 p-8">
      <h1 className="text-3xl font-semibold">Admin</h1>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" type="email" disabled placeholder="Locked" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <PasswordInput id="password" disabled placeholder="Locked" className="input" />
      </div>
      <p role="alert" className="text-sm text-red-600">
        Too many wrong attempts. You can try again in{" "}
        <span className="font-mono font-semibold" aria-live="off">{mm}:{ss}</span>.
      </p>
      <button className="btn btn-primary w-full" disabled>Sign in</button>
    </div>
  );
}
