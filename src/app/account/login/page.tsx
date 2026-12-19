import Link from "next/link";
import { redirect } from "next/navigation";
import { currentCustomer } from "@/lib/customerAuth";
import { SignInForm } from "@/components/account/Forms";

export const metadata = { title: "Sign in", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await currentCustomer()) redirect(next?.startsWith("/") && !next.startsWith("//") ? next : "/account");
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <div className="container-page grid min-h-[60vh] max-w-md place-items-center py-12">
      <div className="card w-full p-6 sm:p-8">
        <h1 className="text-3xl font-semibold">Sign in</h1>
        <p className="mt-1 text-sm text-muted">
          {next === "/checkout"
            ? "Sign in to check out. Your cart is saved."
            : next === "/track"
              ? "Sign in to follow your orders."
              : "See your orders and check out."}
        </p>
        <div className="mt-6"><SignInForm next={next} /></div>
        <p className="mt-6 text-center text-sm text-muted">
          New here? <Link href={`/account/register${q}`} className="font-semibold text-brand hover:underline">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
