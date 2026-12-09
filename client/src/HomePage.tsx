import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getJSON, type Product } from "./api";
import ProductCard from "./ProductCard";
import { CardGridSkeleton, Skeleton } from "./Skeleton";

type Block<T> = { title: string; items: T[] };
type Banner = { title: string; subtitle: string; link: string };

// Each block loads on its own, so one failure doesn't blank the page.
function useBlock<T>(name: string) {
  return useQuery({ queryKey: ["home", name], queryFn: () => getJSON<Block<T>>(`/api/home/${name}`) });
}

function Banners() {
  const { data, isPending } = useBlock<Banner>("banners");
  if (isPending) return <Skeleton className="mb-8 h-56" />;
  return data?.items.map((b) => (
    <Link key={b.title} to={b.link}
      className="group relative mb-10 flex items-center justify-between overflow-hidden rounded-2xl bg-gradient-to-r from-brand-deep via-surface to-brand-light p-8 md:p-14">
      <div className="relative z-10 max-w-xl">
        <h1 className="text-4xl font-bold md:text-5xl">{b.title}</h1>
        <p className="mt-3 text-lg text-text-secondary">{b.subtitle}</p>
      </div>
      <span aria-hidden className="relative z-10 text-5xl text-accent transition-transform group-hover:translate-x-2">→</span>
      <div aria-hidden className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-accent/20 blur-3xl" />
    </Link>
  ));
}

function ProductRow({ name }: { name: string }) {
  const { data, isPending, error } = useBlock<Product & { wasCents: number }>(name);
  if (isPending) return <CardGridSkeleton />;
  if (error) return <p className="mb-8">This section could not load.</p>;
  return (
    <section className="mb-10">
      <h2 className="mb-4 text-2xl font-bold">{data.title}</h2>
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