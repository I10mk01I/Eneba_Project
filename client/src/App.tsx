import { useQueryClient } from "@tanstack/react-query";
import { Link, Route, Routes } from "react-router-dom";
import { LoginPage, RequireUser, useUser } from "./auth";
import { CartPage, CartProvider, useCart } from "./cart";
import HomePage from "./HomePage";
import ProductPage from "./ProductPage";
import SearchBox from "./SearchBox";
import StorePage from "./StorePage";
import CheckoutPage from "./CheckoutPage";
import OrdersPage from "./OrdersPage";
import Footer from "./Footer";

function Nav() {
  const { data: user } = useUser();
  const { items } = useCart();
  const client = useQueryClient();

  async function signOut() {
    const res = await fetch("/api/auth/logout", { method: "POST" });
    if (res.ok) client.setQueryData(["me"], null);
  }

  return (
    <nav className="flex items-center gap-4 text-base text-text-secondary [&>*:hover]:text-text" >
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
      <div className="flex min-h-screen flex-col bg-brand text-white">
        <header className="sticky top-0 z-20 border-b border-border bg-surface-deep">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3">
            <Link to="/" className="mx-auto text-2xl font-bold">
              <img src="./public/logos/logo.png" className="w-[150px] mx-auto" />
            </Link>
            <SearchBox />
            <Nav />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4">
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
        <Footer />
      </div>
    </CartProvider >
  );
}