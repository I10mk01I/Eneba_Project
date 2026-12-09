import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { getJSON, type ProductPageResult } from "./api";
import { CardGridSkeleton } from "./Skeleton";
import ProductCard from "./ProductCard";

export default function StorePage() {
  // The URL holds the filters, so refresh, Back and shared links all work.
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false); // phones only
  const { data, isPending, error } = useQuery({
    queryKey: ["store", params.toString()],
    queryFn: () => getJSON<ProductPageResult>(`/api/products?${params}`),
    placeholderData: keepPreviousData,
  });

  function update(name: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== "page") next.delete("page"); // new filter, back to page 1
    setParams(next, { replace: name === "min" || name === "max" });
  }

  function clearFilters() {
    const q = params.get("q");
    setParams(q ? { q } : {});
  }

  const chips = (name: string, label: string, options: string[]) => (
    <fieldset className="mb-5">
      <legend className="mb-2 font-bold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {["", ...options].map((value) => {
          const active = (params.get(name) ?? "") === value;
          return (
            <button key={value} aria-pressed={active} onClick={() => update(name, value)}
              className={`rounded-full border px-3 py-1 text-sm transition ${
                active ? "border-accent bg-accent font-bold text-[#1a1a1a]" : "border-purple-light hover:border-accent"
              }`}>
              {value || "All"}
            </button>
          );
        })}
      </div>
    </fieldset>
  );

  const page = Number(params.get("page") ?? 1);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <aside>
        <button className="mb-3 underline lg:hidden" onClick={() => setShowFilters(!showFilters)}>
          {showFilters ? "Hide filters" : "Show filters"}
        </button>
        <div className={`${showFilters ? "block" : "hidden"} rounded-lg bg-surface p-4 lg:block`}>
          {chips("platform", "Platform", ["Steam", "Xbox", "PlayStation"])}
          {chips("region", "Region", ["Global", "Europe"])}
          <fieldset className="mb-5">
            <legend className="mb-2 font-bold">Price (€)</legend>
            <div className="flex gap-2">
              {["min", "max"].map((name) => (
                <input key={name} type="number" min="0" placeholder={name} aria-label={`${name} price`}
                  className="field w-full" value={params.get(name) ?? ""}
                  onChange={(e) => update(name, e.target.value)} />
              ))}
            </div>
          </fieldset>
          <button className="text-sm text-text-secondary underline hover:text-text" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      </aside>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p>{data ? `${data.total} results` : ""}{params.get("q") && ` for “${params.get("q")}”`}</p>
          <select aria-label="Sort" className="field" value={params.get("sort") ?? ""}
            onChange={(e) => update("sort", e.target.value)}>
            <option value="">Default order</option>
            <option value="name">Name</option>
            <option value="price_asc">Cheapest</option>
            <option value="price_desc">Most expensive</option>
          </select>
        </div>

        {isPending && <CardGridSkeleton count={6} className="grid-cols-2 md:grid-cols-3" />}
        {error && <p>Could not load products. Refresh to try again.</p>}
        {data && data.total === 0 && <p>No games match. Try clearing some filters.</p>}
        {data && data.total > 0 && (
          <>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {data.items.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
            <div className="mt-6 flex items-center justify-center gap-4">
              <button disabled={page <= 1} className="rounded border border-purple-light px-4 py-1 disabled:opacity-40"
                onClick={() => update("page", String(page - 1))}>Previous</button>
              <span>Page {page} of {pages}</span>
              <button disabled={page >= pages} className="rounded border border-purple-light px-4 py-1 disabled:opacity-40"
                onClick={() => update("page", String(page + 1))}>Next</button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}