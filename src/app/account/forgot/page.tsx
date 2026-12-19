import Link from "next/link";
import { ForgotForm } from "@/components/account/Forms";
import { smsConfigured } from "@/lib/sms";

export const metadata = { title: "Forgot password", robots: { index: false } };

export const dynamic = "force-dynamic";

export default function ForgotPage() {
  const sms = smsConfigured();
  return (
    <div className="container-page grid min-h-[60vh] max-w-md place-items-center py-12">
      <div className="card w-full p-6 sm:p-8">
        <h1 className="text-3xl font-semibold">Forgot your password?</h1>
        <p className="mt-1 text-sm text-muted">{sms
            ? "Enter the phone number on your account and we'll text you a code to choose a new one. Your email works too."
            : "Enter your phone number or email and we'll email you a code to choose a new one."}</p>
        <div className="mt-6"><ForgotForm /></div>
        <p className="mt-6 text-center text-sm"><Link href="/account/login" className="text-brand hover:underline">Back to sign in</Link></p>
      </div>
    </div>
  );
}
