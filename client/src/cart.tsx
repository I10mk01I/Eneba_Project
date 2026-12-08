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
  if (!items.length) return <p>Your cart is empty. <Link to="/store" className="underline">Browse the store</Link></p>;
  return (
    <>
      {items.map((i) => (
        <div key={i.offerId} className="mb-2 flex justify-between gap-3 rounded bg-surface p-3">
          <span>{i.name} from {i.seller}</span>
          <span>{price(i.priceCents)} <button className="ml-3 underline" onClick={() => remove(i.offerId)}>Remove</button></span>
        </div>
      ))}
      <p className="my-4 text-xl font-bold">Total: {price(total)}</p>
      <Link to="/checkout" className="rounded bg-accent px-4 py-2 font-bold text-black">Checkout</Link>
    </>
  );
}