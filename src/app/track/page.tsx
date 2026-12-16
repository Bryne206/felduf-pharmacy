import { redirect } from "next/navigation";
import { db } from "@/lib/db";

export const metadata = { title: "Track your order" };
export const dynamic = "force-dynamic";

const digits = (v: string) => v.replace(/\D/g, "");

// Looks the order up by reference + the phone number used at checkout.
// Matching the phone means a leaked reference alone is not enough.
async function findOrder(formData: FormData) {
  "use server";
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
  redirect(`/order/${order.reference}`);
}

export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <div className="wrap wrap--narrow page">
      <h1>Track your order</h1>
      <p className="muted" style={{ marginTop: "0.5rem" }}>
        Enter the order reference from your confirmation email and the phone number you
        used at checkout.
      </p>

      <form action={findOrder} className="box" style={{ marginTop: "1.5rem" }}>
        <div className="field">
          <label className="label" htmlFor="reference">Order reference</label>
          <input id="reference" name="reference" required className="input input--mono" placeholder="ORD-1A2B3C4D5E6F" autoComplete="off" />
        </div>
        <div className="field">
          <label className="label" htmlFor="phone">Phone number</label>
          <input id="phone" name="phone" type="tel" required className="input" placeholder="024 000 0000" autoComplete="tel" />
        </div>
        {error && (
          <p role="alert" className="notice notice--danger" style={{ marginTop: "1rem" }}>
            We couldn&apos;t find an order with those details. Check the reference and phone
            number, or message us on WhatsApp.
          </p>
        )}
        <button className="btn btn--primary btn--large" style={{ marginTop: "1.25rem" }}>
          Track order
        </button>
      </form>
    </div>
  );
}
