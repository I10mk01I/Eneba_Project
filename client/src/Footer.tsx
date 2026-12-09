import { Link } from "react-router-dom";

const columns = [
  {
    title: "Browse",
    links: [
      ["Store", "/store"],
      ["Steam keys", "/store?platform=Steam"],
      ["Xbox keys", "/store?platform=Xbox"],
      ["PlayStation keys", "/store?platform=PlayStation"],
    ],
  },
  {
    title: "Account",
    links: [
      ["Sign in", "/login"],
      ["Orders", "/orders"],
      ["Cart", "/cart"],
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-12 border-t border-border bg-surface-deep">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
        <div>
          <p className="text-2xl font-bold">The Gameplace</p>
          <p className="mt-2 max-w-sm text-sm text-text-muted">
            Compare offers from sellers and get your game key instantly.
          </p>
        </div>
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <p className="mb-3 font-bold">{col.title}</p>
            <ul className="space-y-2 text-sm text-text-secondary">
              {col.links.map(([label, to]) => (
                <li key={label}><Link to={to} className="hover:text-text">{label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-border px-4 py-4 text-center text-xs text-text-muted">
        © {new Date().getFullYear()} The Gameplace. Demo project: payments are simulated and cover art is for demonstration only.
      </div>
    </footer>
  );
}