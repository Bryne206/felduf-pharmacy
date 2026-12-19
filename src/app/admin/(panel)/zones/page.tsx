import { requireAdmin } from "@/lib/auth";
import SubmitButton from "@/components/SubmitButton";
import { db } from "@/lib/db";
import { toInputMoney } from "@/lib/money";
import { deleteZone, saveZone } from "../../actions";

function ZoneFields({ zone }: { zone?: { name: string; feeMinor: number; freeOverMinor: number | null; active: boolean; sortOrder: number } }) {
  return (
    <>
      <input name="name" required defaultValue={zone?.name} placeholder="Zone name" className="input" aria-label="Zone name" />
      <input name="fee" required inputMode="decimal" defaultValue={toInputMoney(zone?.feeMinor)} placeholder="Fee (GHS)" className="input" aria-label="Fee" />
      <input name="freeOver" inputMode="decimal" defaultValue={toInputMoney(zone?.freeOverMinor)} placeholder="Free over (GHS)" className="input" aria-label="Free over" />
      <input name="sortOrder" type="number" defaultValue={zone?.sortOrder ?? 0} className="input" aria-label="Sort order" />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={zone?.active ?? true} className="accent-brand" /> Active
      </label>
    </>
  );
}

export default async function AdminZones() {
  await requireAdmin();
  const zones = await db.deliveryZone.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Delivery zones</h1>
        <p className="text-sm text-muted">
          Flat fee per area. Leave “Free over” empty to always charge the fee.
        </p>
      </div>

      <div className="space-y-3">
        {zones.map((z) => (
          <div key={z.id} className="card flex flex-wrap items-center gap-3 p-4">
            <form action={saveZone.bind(null, z.id)} className="grid flex-1 items-center gap-3 sm:grid-cols-6">
              <ZoneFields zone={z} />
              <SubmitButton className="btn btn-ghost !py-2">Save</SubmitButton>
            </form>
            <form action={deleteZone.bind(null, z.id)}>
              <SubmitButton className="btn btn-danger !py-2" confirm="Delete this delivery zone?">Delete</SubmitButton>
            </form>
          </div>
        ))}
      </div>

      <div className="card p-4">
        <h2 className="mb-3 font-semibold">Add a zone</h2>
        <form action={saveZone.bind(null, null)} className="grid items-center gap-3 sm:grid-cols-6">
          <ZoneFields />
          <SubmitButton className="btn btn-primary !py-2">Add</SubmitButton>
        </form>
      </div>
    </div>
  );
}
