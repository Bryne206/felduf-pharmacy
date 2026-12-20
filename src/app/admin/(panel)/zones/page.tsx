import { requireAdmin } from "@/lib/auth";
import SubmitButton from "@/components/SubmitButton";
import { db } from "@/lib/db";
import { formatMoney, toInputMoney } from "@/lib/money";
import Link from "next/link";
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

export default async function AdminZones({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireAdmin();
  const { edit } = await searchParams;
  const zones = await db.deliveryZone.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Delivery zones</h1>
        <p className="text-sm text-muted">Flat fee per area. Leave &ldquo;Free over&rdquo; empty to always charge the fee.</p>
      </div>

      <ul className="card divide-y divide-line">
        {zones.map((z) => (
          <li key={z.id} className="px-4 py-2.5">
            <div className="flex items-center gap-3">
              <div className={`min-w-0 flex-1 ${z.active ? "" : "opacity-60"}`}>
                <p className="truncate text-sm font-semibold">
                  {z.name}
                  {!z.active && <span className="ml-2 rounded-full bg-line px-2 py-0.5 text-[11px] font-semibold text-muted">Off</span>}
                </p>
                <p className="text-xs text-muted">
                  {formatMoney(z.feeMinor)}
                  {z.freeOverMinor != null && `, free over ${formatMoney(z.freeOverMinor)}`}
                </p>
              </div>
              <Link href={edit === z.id ? "/admin/zones" : `/admin/zones?edit=${z.id}`} className="btn btn-ghost !px-3 !py-1.5 text-sm">
                {edit === z.id ? "Close" : "Edit"}
              </Link>
              <form action={deleteZone.bind(null, z.id)}>
                <SubmitButton className="btn btn-danger !px-3 !py-1.5 text-sm" confirm="Delete this delivery zone?">Delete</SubmitButton>
              </form>
            </div>
            {edit === z.id && (
              <form action={saveZone.bind(null, z.id)} className="mt-3 grid items-center gap-2 border-t border-line pt-3 sm:grid-cols-6">
                <ZoneFields zone={z} />
                <SubmitButton className="btn btn-primary !py-2">Save</SubmitButton>
              </form>
            )}
          </li>
        ))}
        {zones.length === 0 && <li className="p-8 text-center text-sm text-muted">No zones yet.</li>}
      </ul>

      <details className="card group">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
          Add a zone
          <span className="text-muted transition group-open:rotate-180" aria-hidden>⌄</span>
        </summary>
        <form action={saveZone.bind(null, null)} className="grid items-center gap-2 border-t border-line px-4 py-3 sm:grid-cols-6">
          <ZoneFields />
          <SubmitButton className="btn btn-primary !py-2">Add</SubmitButton>
        </form>
      </details>
    </div>
  );
}
