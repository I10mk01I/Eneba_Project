import { Link } from "react-router-dom";
import { price, type Product } from "./api";

export default function ProductCard({ product, wasCents = 0 }: { product: Product; wasCents?: number }) {
  return (
    <Link to={`/product/${product.slug}`}
      className="flex flex-col overflow-hidden rounded-lg bg-surface hover:ring-2 hover:ring-accent">
      <img src={product.imageUrl} alt="" className="aspect-[3/4] object-cover" />
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="font-semibold">{product.name}</p>
        <p className="text-sm text-white/70">{product.region}</p>
        <p className="mt-auto text-lg font-bold">
          From {price(product.minPriceCents)}
          {wasCents > 0 && <s className="ml-2 text-sm text-white/60">{price(wasCents)}</s>}
        </p>
      </div>
    </Link>
  );
}