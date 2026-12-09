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
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-1 text-2xl font-bold text-turquoise-light">Payment successful</h1>
        <p className="mb-4 text-text-secondary">Here are your keys. They are also saved in your orders.</p>
        <OrderCard order={pay.data} />
        <Link to="/orders" className="underline">View all orders</Link>
      </div>
    );
  }
  if (pay.data) {
    return <p>Your order is still processing. Check <Link to="/orders" className="underline">your orders</Link> in a moment.</p>;
  }
  if (!items.length) {
    return (
      <div className="panel mx-auto max-w-md text-center">
        <h1 className="mb-2 text-2xl font-bold">Nothing to pay for</h1>
        <Link to="/store" className="btn-primary">Browse the store</Link>
      </div>
    );
  }

  const total = items.reduce((sum, i) => sum + i.priceCents, 0);
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Checkout</h1>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="panel">
          <h2 className="mb-3 text-lg font-bold">Order summary</h2>
          {items.map((i) => (
            <p key={i.offerId} className="flex justify-between gap-4 border-t border-border py-2">
              <span>{i.name} <span className="text-sm text-text-muted">from {i.seller}</span></span>
              <span>{price(i.priceCents)}</span>
            </p>
          ))}
          <p className="mt-2 flex justify-between border-t border-border pt-3 text-xl font-bold">
            <span>Total</span><span>{price(total)}</span>
          </p>
        </section>

        <section className="panel">
          <h2 className="mb-3 text-lg font-bold">Payment</h2>
          <p className="mb-3 rounded bg-surface-deep p-2 text-sm text-text-secondary">
            Test mode: no real money and no card details are used.
          </p>
          <label className="mb-4 flex flex-col gap-1 text-sm text-text-secondary">
            Test card
            <select value={payment} onChange={(e) => setPayment(e.target.value)} className="field text-base">
              <option value="success">Test card ending 4242 (succeeds)</option>
              <option value="declined">Test card ending 0002 (declined)</option>
            </select>
          </label>
          {pay.error && (
            <p role="alert" className="mb-3 rounded bg-pink/20 p-2 text-sm text-pink-light">{pay.error.message}</p>
          )}
          <button disabled={pay.isPending} onClick={() => pay.mutate()} className="btn-primary w-full py-3">
            {pay.isPending ? "Processing..." : `Pay ${price(total)}`}
          </button>
        </section>
      </div>
    </>
  );
}