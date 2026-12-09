export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-lg bg-surface ${className}`} />;
}

export function CardGridSkeleton({ count = 4, className = "grid-cols-2 md:grid-cols-4" }) {
  return (
    <div role="status" aria-label="Loading" className={`grid gap-4 ${className}`}>
      {Array.from({ length: count }, (_, i) => <Skeleton key={i} className="aspect-[3/4]" />)}
    </div>
  );
}