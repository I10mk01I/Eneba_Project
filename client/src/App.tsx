import { Link, Route, Routes } from "react-router-dom";
import ProductList from "./ProductList";
import ProductPage from "./ProductPage";

export default function App() {
  return (
    <div className="min-h-screen bg-[#4618AC] text-white">
      <header className="p-4 text-2xl font-bold">
        <Link to="/">Marketplace</Link>
      </header>
      <main className="mx-auto max-w-5xl p-4">
        <Routes>
          <Route path="/" element={<ProductList />} />
          <Route path="/product/:slug" element={<ProductPage />} />
        </Routes>
      </main>
    </div>
  );
}