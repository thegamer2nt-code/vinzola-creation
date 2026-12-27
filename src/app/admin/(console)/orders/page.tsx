import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { AdminShellHead, OrdersManager } from "@/components/admin/ManagersA";

export const dynamic = "force-dynamic";
export const metadata = { title: "Orders · Admin" };

export default async function AdminOrdersPage() {
  const rows = await db.select().from(orders).orderBy(desc(orders.placedAt)).limit(120);
  const ids = rows.map((r) => r.id);
  const items = ids.length
    ? await db.select().from(orderItems).where(inArray(orderItems.orderId, ids))
    : [];

  return (
    <div>
      <AdminShellHead
        legend="Fulfilment pipeline"
        title="Order management"
        action={
          <span className="legend legend-light">
            {rows.length} orders · {rows.filter((r) => r.status === "Pending").length} pending
          </span>
        }
      />
      <div className="border border-line bg-panel">
        <OrdersManager
          orders={rows.map((o) => ({
            id: o.id,
            orderNumber: o.orderNumber,
            customerName: o.customerName,
            email: o.email,
            status: o.status,
            total: o.total,
            paymentMethod: o.paymentMethod,
            paymentStatus: o.paymentStatus,
            placedAt: o.placedAt.toISOString(),
            trackingNumber: o.trackingNumber,
            carrier: o.carrier ?? "",
            address: (o.address ?? {}) as Record<string, string>,
            items: items
              .filter((i) => i.orderId === o.id)
              .map((i) => ({
                id: i.id,
                name: i.name,
                image: i.image ?? "",
                quantity: i.quantity,
                size: i.size ?? "",
                color: i.color ?? "",
                artworkUrl: i.artworkUrl,
                designId: i.designId,
              })),
          }))}
        />
      </div>
    </div>
  );
}
