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
    <Link href={`/product/${product.slug}`} className="product-card">
      <div className="product-card__media">
        <ProductImage src={product.imageUrl} alt={product.name} kind={product.kind} />
        {(product.requiresPrescription || product.kind === "EQUIPMENT") && (
          <div className="product-card__flags">
            {product.requiresPrescription && <span className="tag tag--dark">Rx</span>}
            {product.kind === "EQUIPMENT" && <span className="tag tag--accent">Equipment</span>}
          </div>
        )}
      </div>
      <div className="product-card__body">
        {product.brand && <p className="product-card__brand">{product.brand}</p>}
        <h3 className="product-card__name">{product.name}</h3>
        <p className="product-card__meta">
          {[product.strength, product.packSize].filter(Boolean).join(" · ")}
        </p>
        <div className="product-card__foot">
          <p className="price">{product.quoteOnly ? "Get a quote" : formatMoney(product.priceMinor)}</p>
          {!product.quoteOnly && (
            <span className={`stock ${stock > 0 ? "stock--in" : "stock--out"}`}>
              {stock > 0 ? "In stock" : "Out of stock"}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
