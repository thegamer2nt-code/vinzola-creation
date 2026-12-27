import { and, asc, desc, eq, gte, inArray, lte, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  productCategories,
  productImages,
  products,
  productVariants,
  reviews,
} from "@/db/schema";

export type ProductMeta = {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  collection: string;
  price: number;
  compareAtPrice: number | null;
  discountPercent: number;
  sku: string;
  fabric: string | null;
  fit: string | null;
  rating: number;
  reviewCount: number;
  soldCount: number;
  isFeatured: boolean;
  isPublished: boolean;
  description: string;
  categoryName: string | null;
  categorySlug: string | null;
  image: string;
  images: string[];
  colors: { name: string; hex: string }[];
  sizes: string[];
  totalStock: number;
};

type Row = typeof products.$inferSelect & {
  categoryName: string | null;
  categorySlug: string | null;
};

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];

async function decorate(rows: Row[]): Promise<ProductMeta[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const imgs = await db
    .select()
    .from(productImages)
    .where(inArray(productImages.productId, ids))
    .orderBy(asc(productImages.position));
  const vars = await db
    .select()
    .from(productVariants)
    .where(inArray(productVariants.productId, ids));

  return rows.map((r) => {
    const mine = imgs.filter((i) => i.productId === r.id);
    const v = vars.filter((x) => x.productId === r.id);
    const colorMap = new Map<string, string>();
    for (const x of v) colorMap.set(x.color, x.colorHex);
    const sizes = Array.from(new Set(v.map((x) => x.size))).sort(
      (a, b) => SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b)
    );
    return {
      id: r.id,
      slug: r.slug,
      name: r.name,
      subtitle: r.subtitle ?? "",
      collection: r.collection,
      price: r.price,
      compareAtPrice: r.compareAtPrice,
      discountPercent: r.discountPercent,
      sku: r.sku,
      fabric: r.fabric,
      fit: r.fit,
      rating: r.rating,
      reviewCount: r.reviewCount,
      soldCount: r.soldCount,
      isFeatured: r.isFeatured,
      isPublished: r.isPublished,
      description: r.description,
      categoryName: r.categoryName,
      categorySlug: r.categorySlug,
      image: mine.find((i) => i.isPrimary)?.url ?? mine[0]?.url ?? "/images/prod-tee.jpg",
      images: mine.map((i) => i.url),
      colors: Array.from(colorMap.entries()).map(([name, hex]) => ({ name, hex })),
      sizes,
      totalStock: v.reduce((s, x) => s + x.stock, 0),
    };
  });
}

export type ProductQuery = {
  category?: string;
  collection?: string;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  size?: string;
  color?: string;
  sort?: "featured" | "newest" | "price-asc" | "price-desc" | "bestselling" | "rating";
  publishedOnly?: boolean;
  limit?: number;
  offset?: number;
};

export async function listProducts(query: ProductQuery = {}): Promise<ProductMeta[]> {
  const conds = [];
  if (query.publishedOnly !== false) conds.push(eq(products.isPublished, true));
  if (query.category) conds.push(eq(products.collection, query.category));
  if (query.q) {
    const like = `%${query.q.replace(/[%_]/g, "")}%`;
    conds.push(
      or(
        sql`lower(${products.name}) like lower(${like})`,
        sql`lower(${products.description}) like lower(${like})`,
        sql`lower(${products.sku}) like lower(${like})`
      )!
    );
  }
  if (typeof query.minPrice === "number") conds.push(gte(products.price, query.minPrice));
  if (typeof query.maxPrice === "number") conds.push(lte(products.price, query.maxPrice));

  const where = conds.length ? and(...conds) : undefined;

  const order = {
    featured: [desc(products.isFeatured), desc(products.soldCount)],
    newest: [desc(products.createdAt)],
    "price-asc": [asc(products.price)],
    "price-desc": [desc(products.price)],
    bestselling: [desc(products.soldCount)],
    rating: [desc(products.rating), desc(products.reviewCount)],
  }[query.sort ?? "featured"];

  const base = db
    .select({
      product: products,
      categoryName: productCategories.name,
      categorySlug: productCategories.slug,
    })
    .from(products)
    .leftJoin(productCategories, eq(products.categoryId, productCategories.id))
    .where(where)
    .orderBy(...order)
    .limit(query.limit ?? 60)
    .offset(query.offset ?? 0);

  const joined = await base;
  const rows: Row[] = joined.map((j) => ({
    ...j.product,
    categoryName: j.categoryName,
    categorySlug: j.categorySlug,
  }));
  let meta = await decorate(rows);

  if (query.size) meta = meta.filter((m) => m.sizes.includes(query.size!));
  if (query.color) meta = meta.filter((m) => m.colors.some((c) => c.name === query.color));
  return meta;
}

export async function listCategories() {
  return db.select().from(productCategories).orderBy(asc(productCategories.sortOrder));
}

export async function getProduct(slug: string) {
  const rows = await db
    .select({
      product: products,
      categoryName: productCategories.name,
      categorySlug: productCategories.slug,
    })
    .from(products)
    .leftJoin(productCategories, eq(products.categoryId, productCategories.id))
    .where(eq(products.slug, slug))
    .limit(1);
  if (!rows[0]) return null;
  const [meta] = await decorate([
    { ...rows[0].product, categoryName: rows[0].categoryName, categorySlug: rows[0].categorySlug },
  ]);
  return meta!;
}

export async function getProductReviews(productId: string) {
  return db
    .select()
    .from(reviews)
    .where(eq(reviews.productId, productId))
    .orderBy(desc(reviews.createdAt))
    .limit(40);
}

export async function getVariants(productId: string) {
  const rows = await db
    .select()
    .from(productVariants)
    .where(eq(productVariants.productId, productId));
  return rows;
}

export async function getRelated(productId: string, categorySlug: string | null, limit = 4) {
  const all = await listProducts({ limit: 24 });
  const same = all.filter((p) => p.id !== productId && p.categorySlug === categorySlug);
  const rest = all.filter((p) => p.id !== productId && p.categorySlug !== categorySlug);
  return [...same, ...rest].slice(0, limit);
}

export async function getHomeCollections() {
  const [newArrivals, bestSellers, oversized, hoodies, sweatshirts, limited] = await Promise.all([
    listProducts({ collection: "new", limit: 8 }),
    listProducts({ collection: "best", limit: 8 }),
    listProducts({ category: "oversized-tees", limit: 8 }),
    listProducts({ category: "hoodies", limit: 8 }),
    listProducts({ category: "sweatshirts", limit: 8 }),
    listProducts({ collection: "limited", limit: 4 }),
  ]);
  return { newArrivals, bestSellers, oversized, hoodies, sweatshirts, limited };
}
