import { desc, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, products, reviews, users } from "@/db/schema";
import { AdminShellHead } from "@/components/admin/ManagersA";
import { Legend, Tag } from "@/components/ui";
import { formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reports · Admin" };

export default async function AdminReportsPage() {
  const [totals, byDay, productRows, customerRows] = await Promise.all([
    db
      .select({
        orders: sql<string>`count(*)::int`,
        revenue: sql<string>`coalesce(sum(case when status <> 'Cancelled' then total end),0)::int`,
        discount: sql<string>`coalesce(sum(discount),0)::int`,
        avg: sql<string>`coalesce(avg(case when status <> 'Cancelled' then total end),0)::int`,
        cod: sql<string>`count(*) filter (where payment_method = 'cod')::int`,
        online: sql<string>`count(*) filter (where payment_method <> 'cod')::int`,
      })
      .from(orders),
    db.execute(sql`
      select to_char(date_trunc('day', placed_at), 'YYYY-MM-DD') as day,
             count(*)::int as orders,
             coalesce(sum(case when status <> 'Cancelled' then total end),0)::int as revenue
      from orders
      group by date_trunc('day', placed_at)
      order by 1 desc
      limit 14`),
    db.execute(sql`
      select p.name, p.sku, p.sold_count, p.price, p.rating,
             coalesce(sum(v.stock),0)::int as stock
      from products p left join product_variants v on v.product_id = p.id
      group by p.id order by p.sold_count desc limit 10`),
    db.execute(sql`
      select u.name, u.email, count(o.id)::int as orders,
             coalesce(sum(o.total),0)::int as spend
      from users u left join orders o on o.user_id = u.id
      where u.role = 'customer'
      group by u.id order by spend desc limit 10`),
  ]);

  const t = totals[0]!;
  const days = (byDay.rows ?? byDay) as { day: string; orders: number; revenue: number }[];
  const prods = (productRows.rows ?? productRows) as Record<string, unknown>[];
  const custs = (customerRows.rows ?? customerRows) as Record<string, unknown>[];

  const exports = [
    ["orders", "Order list"],
    ["revenue", "Daily revenue"],
    ["products", "Product performance"],
    ["customers", "Customer spend"],
  ];

  return (
    <div>
      <AdminShellHead
        legend="Business intelligence"
        title="Reports"
        action={
          <div className="flex flex-wrap gap-2">
            {exports.map(([key, label]) => (
              <a
                key={key}
                href={`/api/admin/export?report=${key}`}
                className="flex items-center gap-1.5 border border-line px-3 py-2 text-[10px] uppercase tracking-[0.14em] text-mute hover:border-chalk hover:text-chalk"
              >
                {label} · CSV
              </a>
            ))}
          </div>
        }
      />

      <div className="grid gap-px bg-line sm:grid-cols-3 xl:grid-cols-6">
        {[
          ["Total orders", String(t.orders)],
          ["Total revenue", formatINR(Number(t.revenue))],
          ["Discounts given", formatINR(Number(t.discount))],
          ["Average order", formatINR(Number(t.avg))],
          ["COD orders", String(t.cod)],
          ["Online paid", String(t.online)],
        ].map(([k, v]) => (
          <div key={k} className="bg-panel p-5">
            <p className="legend">{k}</p>
            <p className="tnum display mt-3 text-2xl text-chalk">{v}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="border border-line bg-panel">
          <div className="border-b border-line px-5 py-3.5">
            <Legend>Daily revenue — last 14 days</Legend>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line">
                {["Date", "Orders", "Revenue"].map((h) => (
                  <th key={h} className="legend px-5 py-3 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.day} className="border-b border-line-soft">
                  <td className="tnum px-5 py-2.5 text-mute">{d.day}</td>
                  <td className="tnum px-5 py-2.5 text-chalk">{d.orders}</td>
                  <td className="tnum px-5 py-2.5 text-chalk">{formatINR(Number(d.revenue))}</td>
                </tr>
              ))}
              {days.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-5 py-8 text-center text-sm text-mute">
                    No orders recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        <section className="border border-line bg-panel">
          <div className="border-b border-line px-5 py-3.5">
            <Legend>Top customers by spend</Legend>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line">
                {["Customer", "Orders", "Spend"].map((h) => (
                  <th key={h} className="legend px-5 py-3 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {custs.map((c) => (
                <tr key={String(c.email)} className="border-b border-line-soft">
                  <td className="px-5 py-2.5">
                    <p className="text-chalk">{String(c.name)}</p>
                    <p className="legend">{String(c.email)}</p>
                  </td>
                  <td className="tnum px-5 py-2.5 text-mute">{String(c.orders)}</td>
                  <td className="tnum px-5 py-2.5 text-chalk">{formatINR(Number(c.spend))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="mt-6 border border-line bg-panel">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <Legend>Product performance</Legend>
          <Tag tone="violet">{prods.length} tracked</Tag>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-line">
                {["Product", "SKU", "Price", "Sold", "Stock", "Rating"].map((h) => (
                  <th key={h} className="legend px-5 py-3 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {prods.map((p) => (
                <tr key={String(p.sku)} className="border-b border-line-soft">
                  <td className="px-5 py-3 text-chalk">{String(p.name)}</td>
                  <td className="tnum px-5 py-3 text-mute">{String(p.sku)}</td>
                  <td className="tnum px-5 py-3 text-mute">{formatINR(Number(p.price))}</td>
                  <td className="tnum px-5 py-3 text-chalk">{String(p.sold_count)}</td>
                  <td className="tnum px-5 py-3 text-mute">{String(p.stock)}</td>
                  <td className="tnum px-5 py-3 text-violet-2">★ {String(p.rating)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
