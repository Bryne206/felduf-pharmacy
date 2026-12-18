import Link from "next/link";
import { ResetForm } from "@/components/account/Forms";

export const metadata = { title: "Choose a new password", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <div className="container-page grid min-h-[60vh] max-w-md place-items-center py-12">
      <div className="card w-full p-6 sm:p-8">
        <h1 className="text-3xl font-semibold">Choose a new password</h1>
        {token ? (
          <div className="mt-6"><ResetForm token={token} /></div>
        ) : (
          <p className="mt-4 text-sm text-muted">
            This link is incomplete. <Link href="/account/forgot" className="text-brand underline">Ask for a new one</Link>.
          </p>
        )}
      </div>
    </div>
  );
}
