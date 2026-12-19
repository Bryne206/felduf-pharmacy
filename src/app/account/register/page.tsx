import Link from "next/link";
import { redirect } from "next/navigation";
import { currentCustomer } from "@/lib/customerAuth";
import { RegisterForm } from "@/components/account/Forms";

export const metadata = { title: "Create an account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await currentCustomer()) redirect("/account");
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <div className="container-page grid min-h-[60vh] max-w-md place-items-center py-12">
      <div className="card w-full p-6 sm:p-8">
        <h1 className="text-3xl font-semibold">Create an account</h1>
        <p className="mt-1 text-sm text-muted">
          {next === "/checkout"
            ? "You need an account to check out. Your cart is saved."
            : "Check out, follow your orders and keep your delivery details in one place."}
        </p>
        <div className="mt-6"><RegisterForm next={next} /></div>
        <p className="mt-6 text-center text-sm text-muted">
          Already have an account? <Link href={`/account/login${q}`} className="font-semibold text-brand hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
