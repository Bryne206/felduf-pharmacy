import { db } from "@/lib/db";
import { config, whatsappLink } from "@/lib/config";
import QuoteForm from "@/components/QuoteForm";
import Icon from "@/components/Icons";

export const metadata = { title: "Request a quote" };
export const dynamic = "force-dynamic";

export default async function QuotePage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string }>;
}) {
  const { product: slug } = await searchParams;
  const product = slug
    ? await db.product.findUnique({ where: { slug }, select: { id: true, name: true } })
    : null;

  return (
    <div className="wrap wrap--medium page">
      <div className="quote-layout">
        <div>
          <h1>Request a quote</h1>
          <p className="muted" style={{ marginTop: "0.75rem" }}>
            Buying for a clinic, hospital or in bulk? Tell us what you need and
            we&apos;ll reply with pricing and delivery details, usually the same day.
          </p>
          <QuoteForm productId={product?.id} productName={product?.name} />
        </div>

        <aside className="box quote-aside">
          <h2>Prefer to chat?</h2>
          <p className="muted small">
            Message us directly on WhatsApp or call {config.phone}.
          </p>
          <a
            href={whatsappLink(product ? `Hello, I'd like a quote for "${product.name}".` : "Hello, I'd like a quote.")}
            target="_blank"
            rel="noopener"
            className="btn btn--whatsapp btn--block"
          >
            <Icon name="whatsapp" className="icon icon--light" /> Chat on WhatsApp
          </a>
        </aside>
      </div>
    </div>
  );
}
