import { useQueryClient } from "@tanstack/react-query";
import { Link, Route, Routes } from "react-router-dom";
import { LoginPage, RequireUser, useUser } from "./auth";
import { CartPage, CartProvider, useCart } from "./cart";
import HomePage from "./HomePage";
import ProductPage from "./ProductPage";
import SearchBox from "./SearchBox";
import StorePage from "./StorePage";
import CheckoutPage from "./CheckoutPage"; 
import OrdersPage from "./OrdersPage"

function Nav() {
  const { data: user } = useUser();
  const { items } = useCart();
  const client = useQueryClient();

  async function signOut() {
    const res = await fetch("/api/auth/logout", { method: "POST" });
    if (res.ok) client.setQueryData(["me"], null);
  }

  return (
    <nav className="flex gap-4 text-base">
      <Link to="/store">Store</Link>
      <Link to="/cart">Cart ({items.length})</Link>
      {user ? (
        <>
          <Link to="/orders">Orders</Link>
          <button onClick={signOut}>Sign out</button>
        </>
      ) : <Link to="/login">Sign in</Link>}
    </nav>
  );
}

export default function App() {
  return (
    <CartProvider>
      <div className="min-h-screen bg-brand text-white">
        <header className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 p-4 text-2xl font-bold">
          <Link to="/">Marketplace</Link>
          <SearchBox />
          <Nav />
        </header>
        <main className="mx-auto max-w-5xl p-4">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/store" element={<StorePage />} />
            <Route path="/product/:slug" element={<ProductPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/checkout" element={<RequireUser><CheckoutPage /></RequireUser>} />
            <Route path="/orders" element={<RequireUser><OrdersPage /></RequireUser>} />
          </Routes>
        </main>
      </div>
    </CartProvider>
  );
}