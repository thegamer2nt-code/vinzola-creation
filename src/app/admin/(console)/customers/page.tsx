import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, users } from "@/db/schema";
import { AdminShellHead } from "@/components/admin/ManagersA";
import { CustomersManager } from "@/components/admin/ManagersB";

export const dynamic = "force-dynamic";
export const metadata = { title: "Customers · Admin" };

export default async function AdminCustomersPage() {
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      isActive: users.isActive,
      createdAt: users.createdAt,
      orderCount: sql<string>`(select count(*) from orders o where o.user_id = ${users.id})::int`,
      spend: sql<string>`coalesce((select sum(o.total) from orders o where o.user_id = ${users.id} and o.status <> 'Cancelled'),0)::int`,
    })
    .from(users)
    .where(eq(users.role, "customer"))
    .orderBy(desc(users.createdAt));

  return (
    <div>
      <AdminShellHead
        legend="Customer accounts"
        title="Customers"
        action={
          <span className="legend legend-light">
            {rows.length} registered · {rows.filter((r) => r.isActive).length} active
          </span>
        }
      />
      <CustomersManager
        customers={rows.map((r) => ({
          id: r.id,
          name: r.name,
          email: r.email,
          phone: r.phone,
          isActive: r.isActive,
          createdAt: r.createdAt.toISOString(),
          orderCount: Number(r.orderCount),
          spend: Number(r.spend),
        }))}
      />
    </div>
  );
}
