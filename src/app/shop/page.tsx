import type { Metadata } from "next";
import { listCategories, listProducts, type ProductQuery } from "@/lib/catalog";
import { ShopClient } from "@/components/shop/ShopClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Shop VINZOLA CREATION oversized t-shirts, hoodies, sweatshirts and printed tees. Filter by size, colour and price.",
};

type Params = { [k: string]: string | string[] | undefined };

function one(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const query: ProductQuery = {
    q: one(sp.q) || undefined,
    size: one(sp.size) || undefined,
    color: one(sp.color) || undefined,
    minPrice: sp.min ? Number(sp.min) : undefined,
    maxPrice: sp.max ? Number(sp.max) : undefined,
    sort: (one(sp.sort) as ProductQuery["sort"]) || "featured",
    collection: one(sp.collection) || undefined,
    category: one(sp.category) || undefined,
    limit: 60,
  };
  const [products, categories] = await Promise.all([listProducts(query), listCategories()]);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8 md:py-14">
      <header className="border-b border-line pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="legend">Catalogue — SS26</span>
            <h1 className="display mt-3 text-[clamp(2.4rem,7vw,5.5rem)] text-chalk">
              {query.category
                ? categories.find((c) => c.slug === query.category)?.name ?? "Shop"
                : query.collection === "limited"
                  ? "Limited Edition"
                  : "All Products"}
            </h1>
          </div>
          <p className="tnum legend legend-light">
            {String(products.length).padStart(2, "0")} results
            {query.q ? ` for “${query.q}”` : ""}
          </p>
        </div>
      </header>

      <ShopClient products={products} categories={categories} />
    </div>
  );
}
