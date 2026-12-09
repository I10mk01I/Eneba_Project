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
    params.set("q", text.trim());
    params.delete("page");
    setOpen(false);
    navigate(`/store?${params}`);
  }

  return (
    <form onSubmit={submit} className="relative flex-1"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <input value={text} placeholder="Search games" aria-label="Search games"
        className="w-full rounded bg-white p-2 text-base font-normal text-black"
        onChange={(e) => { setText(e.target.value); setOpen(true); }}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)} />
      {open && term.length >= 2 && data && (
        <ul className="absolute z-10 w-full rounded bg-white text-base font-normal text-black shadow-dropdown">
          {data.items.length === 0 && <li className="p-2">No matches. Try another name.</li>}
          {data.items.slice(0, 5).map((p) => (
            <li key={p.id}>
              <Link to={`/product/${p.slug}`} onClick={() => setOpen(false)}
                className="block p-2 hover:bg-gray-100">{p.name}</Link>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}