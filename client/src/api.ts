export type Product = {
  id: string;
  slug: string;
  name: string;
  platform: string;
  region: string;
  description: string;
  imageUrl: string;
  minPriceCents: number;
};

export type Offer = {
  id: string;
  seller: string;
  sellerRating: number;
  priceCents: number;
};

export async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

export const price = (cents: number) => `€${(cents / 100).toFixed(2)}`;

export type ProductPageResult = {
  items: Product[];
  total: number;
  pageSize: number;
};