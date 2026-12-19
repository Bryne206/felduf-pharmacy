import { requireCustomer } from "@/lib/customerAuth";
import { db } from "@/lib/db";
import AccountShell from "@/components/account/AccountShell";
import PhotoForm from "@/components/account/PhotoForm";
import { DetailsForm } from "@/components/account/Forms";

export const metadata = { title: "My profile", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const me = await requireCustomer("/account/profile");
  const zones = await db.deliveryZone.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true },
  });
  return (
    <AccountShell me={me}>
      <div className="card divide-y divide-line">
        <section className="p-5 sm:p-6">
          <h2 className="font-semibold">Photo</h2>
          <div className="mt-3"><PhotoForm name={me.name} initialKey={me.avatarKey} /></div>
        </section>
        <section className="p-5 sm:p-6">
          <h2 className="font-semibold">Your details</h2>
          <p className="mt-0.5 text-sm text-muted">
            Used at checkout. Your phone number is also how you reset a forgotten password.
          </p>
          <div className="mt-4">
            <DetailsForm
              initial={{ name: me.name, phone: me.phone, address: me.address ?? "", zoneId: me.zoneId ?? "" }}
              zones={zones}
            />
          </div>
        </section>
        <section className="p-5 sm:p-6 text-sm">
          <h2 className="font-semibold">Email</h2>
          <p className="mt-1 text-muted">{me.email}. To change it, message us on WhatsApp.</p>
        </section>
      </div>
    </AccountShell>
  );
}
