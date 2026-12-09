import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { price } from "./api";

export type CartItem = { offerId: string; name: string; seller: string; priceCents: number };

type Cart = { items: CartItem[]; add: (i: CartItem) => void; remove: (id: string) => void };

const CartContext = createContext<Cart>({ items: [], add: () => {}, remove: () => {} });
export const useCart = () => useContext(CartContext);

function load(): CartItem[] {
  try {
    return JSON.parse(localStorage.getItem("cart") ?? "[]");
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState(load);
  useEffect(() => localStorage.setItem("cart", JSON.stringify(items)), [items]);

  const add = (item: CartItem) =>
    setItems((old) => (old.some((i) => i.offerId === item.offerId) ? old : [...old, item]));
  const remove = (id: string) => setItems((old) => old.filter((i) => i.offerId !== id));

  return <CartContext.Provider value={{ items, add, remove }}>{children}</CartContext.Provider>;
}

export function CartPage() {
  const { items, remove } = useCart();
  const total = items.reduce((sum, i) => sum + i.priceCents, 0);

  if (!items.length) {
    return (
      <div className="panel mx-auto max-w-md text-center">
        <h1 className="mb-2 text-2xl font-bold">Your cart is empty</h1>
        <p className="mb-4 text-text-secondary">Find a game and compare offers.</p>
        <Link to="/store" className="btn-primary">Browse the store</Link>
      </div>
    );
  }
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Your cart ({items.length})</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
        <ul className="space-y-3">
          {items.map((i) => (
            <li key={i.offerId} className="panel flex items-center justify-between gap-4">
              <div>
                <p className="font-semibold">{i.name}</p>
                <p className="text-sm text-text-muted">Sold by {i.seller}</p>
              </div>
              <div className="text-right">
                <p className="font-bold">{price(i.priceCents)}</p>
                <button className="text-sm text-text-secondary underline hover:text-pink-light"
                  onClick={() => remove(i.offerId)}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
        <div className="panel lg:sticky lg:top-24">
          <p className="flex justify-between text-xl font-bold"><span>Total</span><span>{price(total)}</span></p>
          <p className="mb-4 mt-1 text-sm text-text-muted">Keys are delivered instantly after payment.</p>
          <Link to="/checkout" className="btn-primary w-full">Go to checkout</Link>
        </div>
      </div>
    </>
  );
}