import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  orders,
  productVariants,
  products,
  users,
  customPrintOrders,
} from "@/db/schema";
import { Legend, Tag } from "@/components/ui";
import { STATUS_TONE } from "@/components/orders/Status";
import { formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

const KPI_LABELS: Record<string, string> = {};

export default async function AdminOverview() {
  const [orderStats, revenueByDay, bestSellers, lowStock, recent, pendingPrints, customerCount] =
    await Promise.all([
      db
        .select({
          total: sql<string>`count(*)::int`,
          revenue: sql<string>`coalesce(sum(case when status <> 'Cancelled' then total end),0)::int`,
          pending: sql<string>`count(*) filter (where status = 'Pending')::int`,
          completed: sql<string>`count(*) filter (where status = 'Delivered')::int`,
          processing: sql<string>`count(*) filter (where status in ('Confirmed','Processing','Printing','Quality Check'))::int`,
        })
        .from(orders),
      db.execute(sql`
        select to_char(date_trunc('day', placed_at), 'DD Mon') as label,
               coalesce(sum(case when status <> 'Cancelled' then total end),0)::int as revenue,
               count(*)::int as orders
        from orders
        where placed_at > now() - interval '30 days'
        group by date_trunc('day', placed_at)
        order by date_trunc('day', placed_at)`),
      db
        .select({
          name: products.name,
          sold: products.soldCount,
          price: products.price,
          slug: products.slug,
          rating: products.rating,
        })
        .from(products)
        .orderBy(desc(products.soldCount))
        .limit(5),
      db
        .select({
          sku: productVariants.sku,
          size: productVariants.size,
          color: productVariants.color,
          stock: productVariants.stock,
          productId: productVariants.productId,
        })
        .from(productVariants)
        .where(sql`${productVariants.stock} <= 6`)
        .orderBy(productVariants.stock)
        .limit(8),
      db.select().from(orders).orderBy(desc(orders.placedAt)).limit(6),
      db
        .select({ id: customPrintOrders.id, garment: customPrintOrders.garment, status: customPrintOrders.status })
        .from(customPrintOrders)
        .where(sql`${customPrintOrders.status} in ('submitted','approved')`)
        .limit(6),
      db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.role, "customer")),
    ]);

  const kpi = orderStats[0]!;
  const days = (revenueByDay.rows ?? revenueByDay) as { label: string; revenue: number; orders: number }[];
  const maxRev = Math.max(1, ...days.map((d) => Number(d.revenue)));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <Legend className="text-violet-2">Console — live</Legend>
          <h1 className="display mt-2 text-[clamp(1.9rem,4.5vw,3.4rem)] text-chalk">
            Dashboard overview
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="legend legend-light">Updated just now</span>
          <span className="lamp" />
        </div>
      </header>

      {/* KPI grid */}
      <div className="grid gap-px bg-line sm:grid-cols-2 xl:grid-cols-5">
        {[
          ["Total revenue", formatINR(Number(kpi.revenue)), "lifetime", "text-chalk"],
          ["Total orders", String(kpi.total), "all time", "text-chalk"],
          ["Total customers", String(customerCount.length), "registered", "text-chalk"],
          ["Pending orders", String(kpi.pending), "awaiting action", "text-alert"],
          ["Completed", String(kpi.completed), "delivered", "text-[#3ddc97]"],
        ].map(([label, value, sub, tone]) => (
          <div key={label} className="bg-panel p-5">
            <p className="legend">{label}</p>
            <p className={`tnum display mt-3 text-3xl ${tone}`}>{value}</p>
            <p className="legend mt-2">{sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        {/* revenue chart */}
        <section className="border border-line bg-panel">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <div>
              <Legend>Revenue analytics</Legend>
              <p className="mt-1 text-sm text-mute">Last 30 days · {days.length} trading days</p>
            </div>
            <Link
              href="/api/admin/export?report=revenue"
              className="legend legend-light border border-line px-3 py-1.5 hover:border-chalk hover:text-chalk"
            >
              CSV
            </Link>
          </div>
          <div className="p-5">
            <div className="flex h-56 items-end gap-1.5">
              {days.length === 0 && (
                <p className="legend self-center">No orders in the last 30 days yet.</p>
              )}
              {days.map((d) => (
                <div key={d.label} className="group relative flex-1">
                  <div
                    className="w-full bg-gradient-to-t from-violet/40 to-violet transition-all duration-500"
                    style={{
                      height: `${Math.max(4, (Number(d.revenue) / maxRev) * 200)}px`,
                    }}
                  />
                  <div className="pointer-events-none absolute -top-9 left-1/2 hidden -translate-x-1/2 whitespace-nowrap border border-line bg-[#0b0b0e] px-2 py-1 text-[10px] text-chalk group-hover:block">
                    {formatINR(Number(d.revenue))}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex justify-between border-t border-line pt-3">
              <span className="legend">{days[0]?.label ?? "—"}</span>
              <span className="legend legend-light">
                Peak {formatINR(maxRev)} · {days.length} days
              </span>
              <span className="legend">{days[days.length - 1]?.label ?? "—"}</span>
            </div>
          </div>
        </section>

        {/* best sellers */}
        <section className="border border-line bg-panel">
          <div className="border-b border-line px-5 py-3.5">
            <Legend>Best selling products</Legend>
          </div>
          <ul className="divide-y divide-line">
            {bestSellers.map((p, i) => (
              <li key={p.slug} className="flex items-center gap-4 px-5 py-3.5">
                <span className="tnum legend w-5">{String(i + 1).padStart(2, "0")}</span>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/product/${p.slug}`}
                    className="truncate text-sm text-chalk hover:text-violet-2"
                  >
                    {p.name}
                  </Link>
                  <p className="legend mt-1">
                    {formatINR(p.price)} · ★ {p.rating}
                  </p>
                </div>
                <div className="w-24">
                  <div className="h-1 w-full bg-raise">
                    <div
                      className="h-full bg-violet"
                      style={{
                        width: `${Math.min(100, (p.sold / Math.max(1, bestSellers[0]!.sold)) * 100)}%`,
                      }}
                    />
                  </div>
                  <p className="tnum legend mt-1.5 text-right">{p.sold} sold</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        {/* recent orders */}
        <section className="border border-line bg-panel">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <Legend>Recent orders</Legend>
            <Link href="/admin/orders" className="legend legend-light hover:text-violet-2">
              Manage all →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="border-b border-line">
                  {["Order", "Customer", "Status", "Payment", "Total"].map((h) => (
                    <th key={h} className="legend px-5 py-3 text-left">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id} className="border-b border-line-soft hover:bg-raise/60">
                    <td className="tnum px-5 py-3 text-chalk">{o.orderNumber}</td>
                    <td className="px-5 py-3 text-mute">
                      {o.customerName}
                      <span className="legend block">{o.email}</span>
                    </td>
                    <td className="px-5 py-3">
                      <Tag tone={STATUS_TONE[o.status] ?? "neutral"}>{o.status}</Tag>
                    </td>
                    <td className="px-5 py-3 text-xs capitalize text-mute">
                      {o.paymentMethod} · {o.paymentStatus}
                    </td>
                    <td className="tnum px-5 py-3 text-chalk">{formatINR(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* low stock + prints */}
        <div className="space-y-6">
          <section className="border border-line bg-panel">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <Legend>Low stock alerts</Legend>
              <Tag tone="alert">{lowStock.length} at risk</Tag>
            </div>
            {lowStock.length === 0 ? (
              <p className="px-5 py-6 text-sm text-mute">Every variant is above the threshold.</p>
            ) : (
              <ul className="divide-y divide-line">
                {lowStock.map((v) => (
                  <li key={v.sku} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <p className="tnum text-sm text-chalk">{v.sku}</p>
                      <p className="legend mt-0.5">
                        {v.size} · {v.color}
                      </p>
                    </div>
                    <span
                      className={`tnum text-sm ${v.stock <= 3 ? "text-alert" : "text-chalk"}`}
                    >
                      {v.stock} left
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="border border-line bg-panel">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <Legend>Printing queue</Legend>
              <Link href="/admin/custom-prints" className="legend legend-light hover:text-violet-2">
                Open →
              </Link>
            </div>
            {pendingPrints.length === 0 ? (
              <p className="px-5 py-6 text-sm text-mute">Queue is clear.</p>
            ) : (
              <ul className="divide-y divide-line">
                {pendingPrints.map((p) => (
                  <li key={p.id} className="flex items-center justify-between px-5 py-3">
                    <span className="text-sm text-chalk">{p.garment}</span>
                    <Tag tone={p.status === "approved" ? "success" : "violet"}>{p.status}</Tag>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
