import { useQuery } from "@tanstack/react-query";
import { getJSON, price } from "./api";
import { Skeleton } from "./Skeleton";

export type Order = {
  id: string;
  status: "pending" | "paid" | "failed";
  totalCents: number;
  createdAt: string;
  items: { offerId: string; name: string; seller: string; priceCents: number; key: string }[];
};

const badge = {
  paid: "bg-turquoise text-[#0b2b22]",
  failed: "bg-pink text-white",
  pending: "bg-surface-tooltip text-text-secondary",
};

export function OrderCard({ order }: { order: Order }) {
  return (
    <div className="panel mb-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-text-muted">{new Date(order.createdAt).toLocaleString()}</p>
        <div className="flex items-center gap-3">
          <span className={`rounded px-2 py-0.5 text-xs font-bold capitalize ${badge[order.status]}`}>{order.status}</span>
          <span className="font-bold">{price(order.totalCents)}</span>
        </div>
      </div>
      {order.items.map((i) => (
        <div key={i.offerId} className="flex flex-wrap items-center justify-between gap-2 border-t border-border py-2">
          <span>{i.name} <span className="text-sm text-text-muted">from {i.seller}</span></span>
          {order.status === "paid" && (
            <code className="select-all rounded bg-surface-deep px-2 py-1 text-accent">{i.key}</code>
          )}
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
  if (isPending) return <div className="space-y-4"><Skeleton className="h-28" /><Skeleton className="h-28" /></div>;
  if (error) return <p>Could not load your orders.</p>;
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Your orders</h1>
      {data.length === 0 && <p className="text-text-secondary">No orders yet.</p>}
      {data.map((o) => <OrderCard key={o.id} order={o} />)}
    </>
  );
}