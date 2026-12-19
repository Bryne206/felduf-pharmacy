import Link from "next/link";
import type { Product } from "@prisma/client";
import { formatMoney } from "@/lib/money";
import ProductImage from "./ProductImage";
import QuickAdd from "./shop/QuickAdd";

export default function ProductCard({
  product,
  stock,
  priority = false,
}: {
  product: Product;
  stock: number;
  priority?: boolean; // first row on screen: load the photo straight away
}) {
  const href = `/product/${product.slug}`;
  return (
    <div className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md">
      <Link href={href} className="relative block aspect-square overflow-hidden bg-white">
        <div className="h-full w-full p-4 sm:p-6">
          <ProductImage
            src={product.imageUrl}
            alt={product.name}
            kind={product.kind}
            priority={priority}
            className="rounded-lg !object-contain transition duration-500 group-hover:scale-105"
          />
        </div>
        <div className="absolute left-3 top-3 flex gap-1.5">
          {product.requiresPrescription && (
            <span className="badge bg-ink-fixed/85 text-white">Rx</span>
          )}
          {product.kind === "EQUIPMENT" && (
            <span className="badge bg-accent text-ink-fixed">Equipment</span>
          )}
        </div>
      </Link>
      <div className="flex flex-1 flex-col border-t border-line p-3 sm:p-4">
        {product.brand && (
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
            {product.brand}
          </p>
        )}
        <Link href={href} className="mt-0.5 hover:text-brand">
          <h3 className="line-clamp-2 font-body text-[15px] font-semibold leading-snug">{product.name}</h3>
        </Link>
        <p className="mt-1 line-clamp-1 text-xs text-muted">
          {[product.strength, product.packSize].filter(Boolean).join(" · ")}
        </p>
        <p className={`mt-auto pt-3 font-bold text-brand ${product.quoteOnly ? "text-sm sm:text-base" : "text-base sm:text-xl"}`}>
          {product.quoteOnly ? "Price on request" : formatMoney(product.priceMinor)}
        </p>
        <div className="mt-3">
          {product.quoteOnly ? (
            <Link href={`/quote?product=${product.slug}`} className="btn btn-ghost w-full whitespace-nowrap !px-2 !py-2 text-[13px] sm:text-sm">
              Get a quote
            </Link>
          ) : (
            <QuickAdd productId={product.id} stock={stock} href={href} />
          )}
        </div>
      </div>
    </div>
  );
}
