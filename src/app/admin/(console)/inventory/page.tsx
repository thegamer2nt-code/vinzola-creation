import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { productVariants, products } from "@/db/schema";
import { AdminShellHead } from "@/components/admin/ManagersA";
import { InventoryManager } from "@/components/admin/ManagersB";

export const dynamic = "force-dynamic";
export const metadata = { title: "Inventory · Admin" };

export default async function AdminInventoryPage() {
  const rows = await db
    .select({
      id: productVariants.id,
      sku: productVariants.sku,
      size: productVariants.size,
      color: productVariants.color,
      colorHex: productVariants.colorHex,
      stock: productVariants.stock,
      productName: products.name,
    })
    .from(productVariants)
    .innerJoin(products, eq(productVariants.productId, products.id))
    .orderBy(asc(products.name), asc(productVariants.size));

  const total = rows.reduce((s, r) => s + r.stock, 0);

  return (
    <div>
      <AdminShellHead
        legend="Stock control"
        title="Inventory"
        action={
          <span className="legend legend-light">
            <span className="tnum text-chalk">{total}</span> units across{" "}
            <span className="tnum text-chalk">{rows.length}</span> variants
          </span>
        }
      />
      <div className="border border-line bg-panel">
        <InventoryManager variants={rows} />
      </div>
    </div>
  );
}
