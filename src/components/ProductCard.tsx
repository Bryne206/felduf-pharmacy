import Link from "next/link";
import type { Product } from "@prisma/client";
import { formatMoney } from "@/lib/money";
import ProductImage from "./ProductImage";

export default function ProductCard({
  product,
  stock,
}: {
  product: Product;
  stock: number;
}) {
  return (
    <Link
      href={`/product/${product.slug}`}
      className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-brand/40"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <ProductImage
          src={product.imageUrl}
          alt={product.name}
          kind={product.kind}
          className="transition duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex gap-1.5">
          {product.requiresPrescription && (
            <span className="badge bg-ink-fixed/85 text-white dark:bg-white/20">Rx</span>
          )}
          {product.kind === "EQUIPMENT" && (
            <span className="badge bg-accent text-ink-fixed">Equipment</span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        {product.brand && (
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            {product.brand}
          </p>
        )}
        <h3 className="mt-0.5 line-clamp-2 font-body text-[15px] font-semibold leading-snug">
          {product.name}
        </h3>
        <p className="mt-1 text-xs text-muted">
          {[product.strength, product.packSize].filter(Boolean).join(" · ")}
        </p>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-2 gap-y-0.5 pt-3 sm:pt-4">
          <p className="text-base font-bold text-brand sm:text-lg">
            {product.quoteOnly ? "Get a quote" : formatMoney(product.priceMinor)}
          </p>
          {!product.quoteOnly && (
            <span
              className={`whitespace-nowrap text-xs font-medium ${stock > 0 ? "text-brand" : "text-red-600"}`}
            >
              {stock > 0 ? "In stock" : "Out of stock"}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
