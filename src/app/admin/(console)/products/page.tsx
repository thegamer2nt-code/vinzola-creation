import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { productCategories, productImages, products, productVariants } from "@/db/schema";
import { AdminShellHead, ProductsManager } from "@/components/admin/ManagersA";

export const dynamic = "force-dynamic";

export const metadata = { title: "Products · Admin" };

export default async function AdminProductsPage() {
  const [rows, categories] = await Promise.all([
    db
      .select({
        id: products.id,
        name: products.name,
        slug: products.slug,
        sku: products.sku,
        price: products.price,
        compareAtPrice: products.compareAtPrice,
        discountPercent: products.discountPercent,
        collection: products.collection,
        isPublished: products.isPublished,
        isFeatured: products.isFeatured,
        categoryName: productCategories.name,
        stock: sql<string>`coalesce((select sum(v.stock) from product_variants v where v.product_id = ${products.id}),0)::int`,
        variantCount: sql<string>`(select count(*) from product_variants v where v.product_id = ${products.id})::int`,
      })
      .from(products)
      .leftJoin(productCategories, eq(products.categoryId, productCategories.id))
      .orderBy(asc(products.createdAt)),
    db.select().from(productCategories).orderBy(asc(productCategories.sortOrder)),
  ]);

  const ids = rows.map((r) => r.id);
  const images = ids.length
    ? await db.select().from(productImages).orderBy(asc(productImages.position))
    : [];

  return (
    <div>
      <AdminShellHead
        legend="Catalogue management"
        title="Products"
        action={
          <span className="legend legend-light">
            {rows.filter((r) => r.isPublished).length} live · {rows.length} total
          </span>
        }
      />
      <div className="border border-line bg-panel">
        <ProductsManager
          categories={categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))}
          products={rows.map((r) => ({
            id: r.id,
            name: r.name,
            slug: r.slug,
            sku: r.sku,
            price: r.price,
            compareAtPrice: r.compareAtPrice,
            discountPercent: r.discountPercent,
            collection: r.collection,
            isPublished: r.isPublished,
            isFeatured: r.isFeatured,
            stock: Number(r.stock),
            variantCount: Number(r.variantCount),
            categoryName: r.categoryName,
            images: images.filter((i) => i.productId === r.id).map((i) => i.url),
          }))}
        />
      </div>
    </div>
  );
}
