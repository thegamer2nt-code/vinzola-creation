import { desc } from "drizzle-orm";
import { db } from "@/db";
import { coupons } from "@/db/schema";
import { AdminShellHead } from "@/components/admin/ManagersA";
import { CouponsManager } from "@/components/admin/ManagersB";

export const dynamic = "force-dynamic";
export const metadata = { title: "Marketing · Admin" };

export default async function AdminCouponsPage() {
  const rows = await db.select().from(coupons).orderBy(desc(coupons.createdAt));

  return (
    <div>
      <AdminShellHead
        legend="Coupons, discounts & promotions"
        title="Marketing"
        action={
          <span className="legend legend-light">
            {rows.filter((r) => r.isActive).length} live codes
          </span>
        }
      />
      <CouponsManager
        coupons={rows.map((c) => ({
          id: c.id,
          code: c.code,
          description: c.description ?? "",
          type: c.type,
          value: c.value,
          minOrder: c.minOrder,
          maxUses: c.maxUses,
          usedCount: c.usedCount,
          isActive: c.isActive,
        }))}
      />
    </div>
  );
}
