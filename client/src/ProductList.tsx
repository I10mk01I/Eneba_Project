import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getJSON, price, type Product } from "./api";

export default function ProductList() {
  const { data, isPending, error } = useQuery({
    queryKey: ["products"],
    queryFn: () => getJSON<Product[]>("/api/products"),
  });

  if (isPending) return <p>Loading...</p>;
  if (error) return <p>Could not load products. Refresh to try again.</p>;

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {data.map((p) => (
        <Link key={p.id} to={`/product/${p.slug}`}>
          <img src={p.imageUrl} alt="" className="rounded" />
          <p>{p.name}</p>
          <p className="font-bold">From {price(p.minPriceCents)}</p>
        </Link>
      ))}
    </div>
  );
}