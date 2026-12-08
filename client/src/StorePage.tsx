import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { getJSON, price, type ProductPageResult } from "./api";

const field = "rounded bg-white p-2 text-black";

export default function StorePage() {
  // The URL holds the filters, so refresh, Back and shared links all work.
  const [params, setParams] = useSearchParams();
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

  const select = (name: string, label: string, options: [string, string][]) => (
    <select aria-label={label} className={field} value={params.get(name) ?? ""}
      onChange={(e) => update(name, e.target.value)}>
      <option value="">{label}</option>
      {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select>
  );

  const page = Number(params.get("page") ?? 1);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        {select("platform", "All platforms", [["Steam", "Steam"], ["Xbox", "Xbox"], ["PlayStation", "PlayStation"]])}
        {select("region", "All regions", [["Global", "Global"], ["Europe", "Europe"]])}
        {["min", "max"].map((name) => (
          <input key={name} type="number" min="0" placeholder={`${name} €`} aria-label={`${name} price`}
            className={`${field} w-24`} value={params.get(name) ?? ""}
            onChange={(e) => update(name, e.target.value)} />
        ))}
        {select("sort", "Default order", [["name", "Name"], ["price_asc", "Cheapest"], ["price_desc", "Most expensive"]])}
        <button onClick={() => setParams({})}>Clear all</button>
      </div>

      {isPending && <p>Loading...</p>}
      {error && <p>Could not load products. Refresh to try again.</p>}
      {data && (
        <>
          <p className="mb-2">
            {data.total} results{params.get("q") && ` for “${params.get("q")}”`}
          </p>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {data.items.map((p) => (
              <Link key={p.id} to={`/product/${p.slug}`}>
                <img src={p.imageUrl} alt="" className="rounded" />
                <p>{p.name}</p>
                <p className="font-bold">From {price(p.minPriceCents)}</p>
              </Link>
            ))}
          </div>
          <div className="mt-6 flex justify-center gap-4">
            <button disabled={page <= 1} className="disabled:opacity-40"
              onClick={() => update("page", String(page - 1))}>Previous</button>
            <span>Page {page} of {pages}</span>
            <button disabled={page >= pages} className="disabled:opacity-40"
              onClick={() => update("page", String(page + 1))}>Next</button>
          </div>
        </>
      )}
    </>
  );
}