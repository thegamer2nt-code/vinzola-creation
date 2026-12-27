import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { getProduct, getProductReviews, getRelated, getVariants } from "@/lib/catalog";
import { ProductDetail } from "@/components/product/ProductDetail";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) return { title: "Product" };
  return {
    title: p.name,
    description: p.description.slice(0, 180),
    openGraph: { title: `${p.name} · VINZOLA CREATION`, images: [p.image] },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const [variants, reviewRows, related] = await Promise.all([
    getVariants(product.id),
    getProductReviews(product.id),
    getRelated(product.id, product.categorySlug, 4),
  ]);

  const stats = reviewRows.reduce(
    (acc, r) => {
      acc.sum += r.rating;
      acc.count += 1;
      return acc;
    },
    { sum: 0, count: 0 }
  );

  return (
    <ProductDetail
      product={product}
      variants={variants.map((v) => ({
        id: v.id,
        size: v.size,
        color: v.color,
        colorHex: v.colorHex,
        stock: v.stock,
        sku: v.sku,
      }))}
      reviews={reviewRows.map((r) => ({
        id: r.id,
        author: r.author,
        rating: r.rating,
        title: r.title ?? "",
        body: r.body,
        createdAt: r.createdAt.toISOString(),
      }))}
      average={stats.count ? stats.sum / stats.count : product.rating}
      related={related}
    />
  );
}
