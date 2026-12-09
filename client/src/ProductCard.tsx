import { Link } from "react-router-dom";
import { price, type Product } from "./api";

export default function ProductCard({ product, wasCents = 0 }: { product: Product; wasCents?: number }) {
  const discount = wasCents > product.minPriceCents
    ? Math.round((1 - product.minPriceCents / wasCents) * 100)
    : 0;

  return (
    <Link to={`/product/${product.slug}`}
      className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface transition hover:-translate-y-1 hover:border-border-accent">
      <div className="relative">
        <img src={product.imageUrl} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover" />
        <span className="absolute left-2 top-2 rounded bg-surface-tooltip/90 px-2 py-0.5 text-xs font-bold">
          {product.platform}
        </span>
        {discount > 0 && (
          <span className="absolute right-2 top-2 rounded bg-pink px-2 py-0.5 text-xs font-bold">-{discount}%</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="font-semibold">{product.name}</p>
        <p className="text-sm text-text-muted">{product.region}</p>
        <p className="mt-auto pt-2 text-lg font-bold">
          From {price(product.minPriceCents)}
          {discount > 0 && <s className="ml-2 text-sm font-normal text-text-disabled">{price(wasCents)}</s>}
        </p>
      </div>
    </Link>
  );
}