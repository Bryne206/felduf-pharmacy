import { db } from "@/lib/db";
import { setQuoteStatus } from "../../actions";

export default async function AdminQuotes() {
  const quotes = await db.quoteRequest.findMany({
    orderBy: { createdAt: "desc" },
    include: { product: { select: { name: true } } },
    take: 100,
  });

  return (
    <div className="admin-stack">
      <h1>Quote requests</h1>
      <div className="admin-stack">
        {quotes.map((q) => (
          <div key={q.id} className="quote-card">
            <div className="quote-card__head">
              <div>
                <p><strong>{q.name}{q.organisation ? ` · ${q.organisation}` : ""}</strong></p>
                <p className="muted small">
                  {q.phone}{q.email ? ` · ${q.email}` : ""} · {q.createdAt.toLocaleString("en-GB")}
                </p>
              </div>
              <form action={setQuoteStatus.bind(null, q.id)} className="quote-card__form">
                <select name="status" defaultValue={q.status} className="input input--auto">
                  <option value="NEW">New</option>
                  <option value="CONTACTED">Contacted</option>
                  <option value="CLOSED">Closed</option>
                </select>
                <button className="btn btn--ghost btn--small">Save</button>
              </form>
            </div>
            <div className="quote-card__body">
              {q.product && <p><b>Product:</b> {q.product.name}{q.quantity ? ` × ${q.quantity}` : ""}</p>}
              <p className="muted" style={{ whiteSpace: "pre-line" }}>{q.message}</p>
            </div>
            <a
              href={`https://wa.me/${q.phone.replace(/\D/g, "").replace(/^0/, "233")}`}
              target="_blank"
              rel="noopener"
              className="btn btn--whatsapp btn--small"
            >
              WhatsApp
            </a>
          </div>
        ))}
        {quotes.length === 0 && <p className="muted">No quote requests yet.</p>}
      </div>
    </div>
  );
}
