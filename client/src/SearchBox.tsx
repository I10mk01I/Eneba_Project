import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getJSON, type ProductPageResult } from "./api";

export default function SearchBox() {
  const [text, setText] = useState("");
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Debounce: wait until typing pauses before calling the API.
  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);

  const { data } = useQuery({
    queryKey: ["suggest", term],
    queryFn: () => getJSON<ProductPageResult>(`/api/products?q=${encodeURIComponent(term)}`),
    enabled: term.length >= 2,
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    // Keep the current filters when already in the store.
    const params = new URLSearchParams(location.pathname === "/store" ? location.search : "");
    if (text.trim()) params.set("q", text.trim());
    else params.delete("q");
    params.delete("page");
    setOpen(false);
    navigate(`/store?${params}`);
  }

  return (
    <form role="search" onSubmit={submit} className="relative min-w-[220px] flex-1"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <label htmlFor="search" className="sr-only">Search games</label>
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3">
          <svg className="h-4 w-4 text-brand" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"
            width="24" height="24" fill="none" viewBox="0 0 24 24">
            <path stroke="currentColor" strokeLinecap="round" strokeWidth="2"
              d="m21 21-3.5-3.5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z" />
          </svg>
        </div>
        <input id="search" type="search" autoComplete="off" value={text} placeholder="Search games"
          className="field block w-full py-3 ps-9 pe-24 text-sm font-normal shadow-xs"
          onChange={(e) => { setText(e.target.value); setOpen(true); }}
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)} />
        <button type="submit" className="btn-primary absolute top-1 bottom-1 end-1 px-5 py-1.5 text-xs">
          Search
        </button>
      </div>
      {open && term.length >= 2 && data && (
        <ul className="absolute top-full z-10 mt-1 w-full overflow-hidden rounded-md bg-white text-base font-normal text-surface-deep shadow-dropdown">
          {data.items.length === 0 && <li className="p-2">No matches. Try another name.</li>}
          {data.items.slice(0, 5).map((p) => (
            <li key={p.id}>
              <Link to={`/product/${p.slug}`} onClick={() => setOpen(false)}
                className="block p-2 hover:bg-purple-light/30">{p.name}</Link>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}