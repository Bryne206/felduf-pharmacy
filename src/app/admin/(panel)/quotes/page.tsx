import { requireAdmin } from "@/lib/auth";
import SubmitButton from "@/components/SubmitButton";
import { db } from "@/lib/db";
import { setQuoteStatus } from "../../actions";

export default async function AdminQuotes() {
  await requireAdmin();
  const quotes = await db.quoteRequest.findMany({
    orderBy: { createdAt: "desc" },
    include: { product: { select: { name: true } } },
    take: 100,
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Quote requests</h1>
      {quotes.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted">No quote requests yet.</div>
      ) : (
        <ul className="card divide-y divide-line">
          {quotes.map((q) => (
            <li key={q.id} className="px-4 py-3">
              <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    {q.name}{q.organisation ? <span className="font-normal text-muted"> · {q.organisation}</span> : ""}
                  </p>
                  <p className="text-xs text-muted">
                    {q.phone}{q.email ? ` · ${q.email}` : ""} · {q.createdAt.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <form action={setQuoteStatus.bind(null, q.id)} className="flex gap-1.5">
                    <select name="status" defaultValue={q.status} className="input !w-auto !py-1 text-sm" aria-label="Quote status">
                      <option value="NEW">New</option>
                      <option value="CONTACTED">Contacted</option>
                      <option value="CLOSED">Closed</option>
                    </select>
                    <SubmitButton className="btn btn-ghost !px-3 !py-1 text-sm">Save</SubmitButton>
                  </form>
                  <a
                    href={`https://wa.me/${q.phone.replace(/\D/g, "").replace(/^0/, "233")}`}
                    target="_blank"
                    rel="noopener"
                    className="btn btn-whatsapp !px-3 !py-1 text-sm"
                  >
                    WhatsApp
                  </a>
                </div>
              </div>
              {q.product && <p className="mt-2 text-sm"><b>Product:</b> {q.product.name}{q.quantity ? ` × ${q.quantity}` : ""}</p>}
              <p className="mt-1 whitespace-pre-line text-sm text-muted">{q.message}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
