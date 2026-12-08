import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getJSON, type Product } from "./api";
import ProductCard from "./ProductCard";

type Block<T> = { title: string; items: T[] };
type Banner = { title: string; subtitle: string; link: string };

// Each block loads on its own, so one failure doesn't blank the page.
function useBlock<T>(name: string) {
  return useQuery({ queryKey: ["home", name], queryFn: () => getJSON<Block<T>>(`/api/home/${name}`) });
}

function Banners() {
  const { data } = useBlock<Banner>("banners");
  return data?.items.map((b) => (
    <Link key={b.title} to={b.link} className="mb-8 block rounded-xl bg-surface p-10">
      <h1 className="text-4xl font-bold">{b.title}</h1>
      <p className="mt-2 text-accent">{b.subtitle}</p>
    </Link>
  ));
}

function ProductRow({ name }: { name: string }) {
  const { data, isPending, error } = useBlock<Product & { wasCents: number }>(name);
  if (isPending) return <p>Loading...</p>;
  if (error) return <p>This section could not load.</p>;
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-2xl font-bold">{data.title}</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {data.items.map((p) => <ProductCard key={p.id} product={p} wasCents={p.wasCents} />)}
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <>
      <Banners />
      <ProductRow name="bestsellers" />
      <ProductRow name="deals" />
    </>
  );
}