import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { getJSON, price, type Offer, type Product } from "./api";
import { useCart } from "./cart";

export default function ProductPage() {
    const { slug } = useParams();
    const { data, isPending, error } = useQuery({
        queryKey: ["product", slug],
        queryFn: () =>
            getJSON<{ product: Product; offers: Offer[] }>(`/api/products/${slug}`),
    });

    const { items, add } = useCart();

    if (isPending) return <p>Loading...</p>;
    if (error) return <p>Could not load this product.</p>;

    const { product, offers } = data;
    return (
        <div className="grid gap-6 md:grid-cols-[300px_1fr]">
            <img src={product.imageUrl} alt={product.name} className="rounded" />
            <div>
                <h1 className="text-3xl font-bold">{product.name}</h1>
                <p>{product.platform}, {product.region}</p>
                <p className="my-4">{product.description}</p>
                <h2 className="text-xl font-bold">Offers</h2>
                {offers.map((o) => (
                    <div key={o.id} className="mt-2 flex justify-between rounded bg-white p-3 text-black">
                        <span>{o.seller} (rated {o.sellerRating.toFixed(1)})</span>
                        <span>
                            <strong>{price(o.priceCents)}</strong>
                            <button className="ml-3 rounded bg-accent px-3 py-1 font-bold animate-wiggle"
                                onClick={() => add({ offerId: o.id, name: product.name, seller: o.seller, priceCents: o.priceCents })}>
                                {items.some((i) => i.offerId === o.id) ? "In cart" : "Add to cart"}
                            </button>
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}