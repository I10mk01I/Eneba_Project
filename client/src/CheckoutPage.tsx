import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { price } from "./api";
import { useCart } from "./cart";
import { OrderCard, type Order } from "./OrdersPage";

export default function CheckoutPage() {
  const { items, remove } = useCart();
  const client = useQueryClient();
  // One ID per attempt: a double click or retry can't create a second order.
  const [attemptId, setAttemptId] = useState(() => crypto.randomUUID());
  const [payment, setPayment] = useState("success");

  const pay = useMutation({
    mutationFn: async (): Promise<Order> => {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offerIds: items.map((i) => i.offerId), idempotencyKey: attemptId, payment }),
      });
      if (!res.ok) {
        setAttemptId(crypto.randomUUID()); // the server answered, so the next try is a new attempt
        throw new Error(await res.text());
      }
      return res.json();
    },
    onSuccess: (order) => {
      if (order.status === "paid") items.forEach((i) => remove(i.offerId));
      client.invalidateQueries({ queryKey: ["orders"] });
    },
  });

  if (pay.data?.status === "paid") {
    return (
      <>
        <h1 className="mb-4 text-2xl font-bold">Thank you! Here are your keys</h1>
        <OrderCard order={pay.data} />
        <Link to="/orders" className="underline">All orders</Link>
      </>
    );
  }
  if (pay.data) return <p>Your order is still processing. Check <Link to="/orders" className="underline">your orders</Link> in a moment.</p>;
  if (!items.length) return <p>Your cart is empty. <Link to="/store" className="underline">Browse the store</Link></p>;

  const total = items.reduce((sum, i) => sum + i.priceCents, 0);
  return (
    <div className="max-w-md">
      <h1 className="mb-4 text-2xl font-bold">Checkout</h1>
      {items.map((i) => (
        <p key={i.offerId} className="flex justify-between">
          <span>{i.name}</span><span>{price(i.priceCents)}</span>
        </p>
      ))}
      <p className="my-4 text-xl font-bold">Total: {price(total)}</p>
      <p className="mb-2 text-sm text-white/70">Test mode: no real money or card details.</p>
      <select value={payment} onChange={(e) => setPayment(e.target.value)} className="mb-3 w-full rounded bg-white p-2 text-black">
        <option value="success">Test card ending 4242 (succeeds)</option>
        <option value="declined">Test card ending 0002 (declined)</option>
      </select>
      {pay.error && <p role="alert" className="mb-2">{pay.error.message}</p>}
      <button disabled={pay.isPending} onClick={() => pay.mutate()}
        className="w-full rounded bg-accent p-3 font-bold text-black disabled:opacity-50">
        {pay.isPending ? "Processing..." : `Pay ${price(total)}`}
      </button>
    </div>
  );
}