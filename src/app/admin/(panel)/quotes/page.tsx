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
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Quote requests</h1>
      <div className="space-y-4">
        {quotes.map((q) => (
          <div key={q.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold">
                  {q.name}{q.organisation ? ` · ${q.organisation}` : ""}
                </p>
                <p className="text-sm text-muted">
                  {q.phone}{q.email ? ` · ${q.email}` : ""} · {q.createdAt.toLocaleString("en-GB")}
                </p>
              </div>
              <form action={setQuoteStatus.bind(null, q.id)} className="flex gap-2">
                <select name="status" defaultValue={q.status} className="input !w-auto !py-1.5">
                  <option value="NEW">New</option>
                  <option value="CONTACTED">Contacted</option>
                  <option value="CLOSED">Closed</option>
                </select>
                <SubmitButton className="btn btn-ghost !py-1.5">Save</SubmitButton>
              </form>
            </div>
            {q.product && <p className="mt-3 text-sm"><b>Product:</b> {q.product.name}{q.quantity ? ` × ${q.quantity}` : ""}</p>}
            <p className="mt-2 whitespace-pre-line text-sm text-muted">{q.message}</p>
            <a
              href={`https://wa.me/${q.phone.replace(/\D/g, "").replace(/^0/, "233")}`}
              target="_blank"
              rel="noopener"
              className="btn btn-whatsapp mt-3 !py-1.5"
            >
              WhatsApp
            </a>
          </div>
        ))}
        {quotes.length === 0 && <p className="text-muted">No quote requests yet.</p>}
      </div>
    </div>
  );
}
