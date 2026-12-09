import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { getJSON, price, type Offer, type Product } from "./api";
import { useCart } from "./cart";
import { Skeleton } from "./Skeleton";

export default function ProductPage() {
    const { slug } = useParams();
    const { items, add } = useCart();
    const { data, isPending, error } = useQuery({
        queryKey: ["product", slug],
        queryFn: () => getJSON<{ product: Product; offers: Offer[] }>(`/api/products/${slug}`),
    });

    if (isPending) return (
        <div className="grid gap-8 md:grid-cols-[300px_1fr]">
            <Skeleton className="aspect-[3/4]" />
            <Skeleton className="h-96" />
        </div>
    );
    if (error) return <p>Could not load this product. <Link to="/store" className="underline">Back to the store</Link></p>;

    const { product, offers } = data;
    const best = offers[0]; // the API sorts offers cheapest first
    const inCart = (id: string) => items.some((i) => i.offerId === id);
    const addButton = (o: Offer, className = "") => (
        <button disabled={inCart(o.id)} className={`btn-primary ${className}`}
            onClick={() => add({ offerId: o.id, name: product.name, seller: o.seller, priceCents: o.priceCents })}>
            {inCart(o.id) ? "In cart" : "Add to cart"}
        </button>
    );

    return (
        <>
            <nav aria-label="Breadcrumb" className="mb-4 text-sm text-text-muted">
                <Link to="/store" className="hover:text-text">Store</Link> /{" "}
                <Link to={`/store?platform=${product.platform}`} className="hover:text-text">{product.platform}</Link> /{" "}
                <span className="text-text-secondary">{product.name}</span>
            </nav>

            <div className="grid gap-8 md:grid-cols-[300px_1fr]">
                <img src={product.imageUrl} alt={product.name}
                    className="aspect-[3/4] w-full self-start rounded-lg object-cover md:sticky md:top-24" />

                <div>
                    <h1 className="text-3xl font-bold">{product.name}</h1>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
                        <span className="rounded bg-surface-tooltip px-2 py-1">{product.platform}</span>
                        <span className="rounded bg-surface-tooltip px-2 py-1 text-turquoise-light">{product.region}</span>
                        <span className="rounded bg-surface-tooltip px-2 py-1">Digital key</span>
                    </div>

                    {best ? (
                        <div className="mt-6 rounded-lg bg-surface p-4">
                            <p className="text-sm text-text-muted">Best price, sold by {best.seller}</p>
                            <p className="my-1 text-3xl font-bold">{price(best.priceCents)}</p>
                            {addButton(best, "w-full sm:w-auto")}
                        </div>
                    ) : (
                        <p className="mt-6">No offers for this game yet.</p>
                    )}

                    <h2 className="mb-3 mt-8 text-xl font-bold">Compare {offers.length} offers</h2>
                    <div className="overflow-x-auto rounded-lg bg-surface">
                        <table className="w-full text-left">
                            <thead className="text-sm text-text-muted">
                                <tr>
                                    <th className="px-4 py-3 font-normal">Seller</th>
                                    <th className="px-4 py-3 font-normal">Rating</th>
                                    <th className="px-4 py-3 text-right font-normal">Price</th>
                                    <th className="px-4 py-3"><span className="sr-only">Action</span></th>
                                </tr>
                            </thead>
                            <tbody>
                                {offers.map((o, index) => (
                                    <tr key={o.id} className="border-t border-border">
                                        <td className="px-4 py-3">
                                            {o.seller}
                                            {index === 0 && (
                                                <span className="ml-2 rounded bg-turquoise px-2 py-0.5 text-xs font-bold text-[#0b2b22]">
                                                    Best price
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-text-secondary">★ {o.sellerRating.toFixed(1)}</td>
                                        <td className="px-4 py-3 text-right font-bold">{price(o.priceCents)}</td>
                                        <td className="px-4 py-3 text-right">{addButton(o, "px-3 py-1.5 text-sm")}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <h2 className="mb-2 mt-8 text-xl font-bold">About this game</h2>
                    <p className="text-text-secondary">{product.description}</p>
                </div>
            </div>
        </>
    );
}