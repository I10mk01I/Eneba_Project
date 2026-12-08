import { Link, Route, Routes } from "react-router-dom";
import ProductPage from "./ProductPage";
import HomePage from "./HomePage.tsx";
import SearchBox from "./SearchBox";
import StorePage from "./StorePage";

export default function App() {
  return (
    <div className="min-h-screen bg-[#4618AC] text-white">
      <header className="mx-auto flex max-w-5xl items-center gap-4 p-4 text-2xl font-bold">
        <Link to="/">Marketplace</Link>
        <SearchBox />
        <Link to="/store" className="text-base">Store</Link>
      </header>
      <main className="mx-auto max-w-5xl p-4">
        <Routes>
          <Route path="/" element={<HomePage />}></Route>
          {/* <Route path="/" element={<Navigate to="/store" replace />} /> */}
          <Route path="/store" element={<StorePage />} />
          <Route path="/product/:slug" element={<ProductPage />} />
        </Routes>
      </main>
    </div>
  );
}