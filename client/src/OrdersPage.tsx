import { useQuery } from "@tanstack/react-query";
import { getJSON, price } from "./api";

export type Order = {
  id: string;
  status: "pending" | "paid" | "failed";
  totalCents: number;
  createdAt: string;
  items: { offerId: string; name: string; seller: string; priceCents: number; key: string }[];
};

export function OrderCard({ order }: { order: Order }) {
  return (
    <div className="mb-4 rounded-lg bg-surface p-4">
      <p className="text-sm text-white/70">
        {new Date(order.createdAt).toLocaleString()} · {order.status} · {price(order.totalCents)}
      </p>
      {order.items.map((i) => (
        <div key={i.offerId} className="mt-2 flex flex-wrap justify-between gap-2">
          <span>{i.name} from {i.seller}</span>
          {order.status === "paid" && <code className="select-all rounded bg-black/30 px-2 py-1">{i.key}</code>}
        </div>
      ))}
    </div>
  );
}

export default function OrdersPage() {
  const { data, isPending, error } = useQuery({
    queryKey: ["orders"],
    queryFn: () => getJSON<Order[]>("/api/orders"),
  });
  if (isPending) return <p>Loading...</p>;
  if (error) return <p>Could not load your orders.</p>;
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Your orders</h1>
      {data.length === 0 && <p>No orders yet.</p>}
      {data.map((o) => <OrderCard key={o.id} order={o} />)}
    </>
  );
}