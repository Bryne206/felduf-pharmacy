import SubmitButton from "@/components/SubmitButton";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { allow } from "@/lib/ratelimit";
import { grantOrderAccessNow } from "@/lib/orderAccess";

export const metadata = { title: "Track your order" };
export const dynamic = "force-dynamic";

const digits = (v: string) => v.replace(/\D/g, "");

// Looks the order up by reference + the phone number used at checkout.
// Matching the phone means a leaked reference alone is not enough.
async function findOrder(formData: FormData) {
  "use server";
  if (!(await allow("track", 10, 10 * 60))) redirect("/track?error=wait");
  let ref = String(formData.get("reference") ?? "").replace(/\s/g, "").toUpperCase();
  const phone = digits(String(formData.get("phone") ?? ""));
  if (ref && !ref.startsWith("ORD-")) ref = `ORD-${ref}`;
  if (ref.length < 8 || phone.length < 7) redirect("/track?error=1");

  const order = await db.order.findUnique({
    where: { reference: ref },
    select: { reference: true, phone: true },
  });
  // Compare the last 9 digits so 024… and +233 24… both match.
  if (!order || digits(order.phone).slice(-9) !== phone.slice(-9)) redirect("/track?error=1");
  // Phone matched: this browser may now see the full order page.
  await grantOrderAccessNow(order.reference);
  redirect(`/order/${order.reference}`);
}

export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; ref?: string }>;
}) {
  const { error, ref } = await searchParams;
  return (
    <div className="container-page max-w-xl py-10">
      <h1 className="text-3xl font-semibold sm:text-4xl">Track your order</h1>
      <p className="mt-2 text-muted">
        Enter the order reference from your confirmation email and the phone number you
        used at checkout.
      </p>

      <form action={findOrder} className="card mt-6 space-y-4 p-6">
        <div>
          <label className="label" htmlFor="reference">Order reference</label>
          <input id="reference" name="reference" defaultValue={ref} required className="input font-mono" placeholder="ORD-1A2B3C4D5E6F" autoComplete="off" />
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone number</label>
          <input id="phone" name="phone" type="tel" required className="input" placeholder="024 000 0000" autoComplete="tel" />
        </div>
        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {error === "wait"
              ? "Too many tries. Please wait a few minutes and try again."
              : "We couldn’t find an order with those details. Check the reference and phone number, or message us on WhatsApp."}
          </p>
        )}
        <SubmitButton className="btn btn-primary">Track order</SubmitButton>
      </form>
    </div>
  );
}
