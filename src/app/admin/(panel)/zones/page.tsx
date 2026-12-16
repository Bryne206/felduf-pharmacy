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
      <label className="check">
        <input type="checkbox" name="active" defaultChecked={zone?.active ?? true} /> Active
      </label>
    </>
  );
}

export default async function AdminZones() {
  const zones = await db.deliveryZone.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });

  return (
    <div className="admin-stack">
      <div>
        <h1>Delivery zones</h1>
        <p className="muted small" style={{ marginTop: "0.25rem" }}>
          Flat fee per area. Leave “Free over” empty to always charge the fee.
        </p>
      </div>

      <div className="admin-stack" style={{ marginTop: 0 }}>
        {zones.map((z) => (
          <div key={z.id} className="zone-row">
            <form action={saveZone.bind(null, z.id)} className="zone-form">
              <ZoneFields zone={z} />
              <button className="btn btn--ghost btn--small">Save</button>
            </form>
            <form action={deleteZone.bind(null, z.id)}>
              <button className="btn btn--danger btn--small">Delete</button>
            </form>
          </div>
        ))}
      </div>

      <div className="zone-add">
        <h2>Add a zone</h2>
        <form action={saveZone.bind(null, null)} className="zone-form">
          <ZoneFields />
          <button className="btn btn--primary btn--small">Add</button>
        </form>
      </div>
    </div>
  );
}
