import { NextRequest, NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { apiAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

function csv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "no_data\n";
  const headers = Object.keys(rows[0]!);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => esc(r[h])).join(",")),
  ].join("\n");
}

/** GET /api/admin/export?report=orders|revenue|products|customers */
export async function GET(req: NextRequest) {
  const admin = await apiAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const report = req.nextUrl.searchParams.get("report") ?? "orders";
  let rows: Record<string, unknown>[] = [];

  try {
    if (report === "revenue") {
      const r = await db.execute(sql`
        select date_trunc('day', placed_at)::date as day,
               count(*)::int as orders,
               coalesce(sum(total),0)::int as revenue,
               coalesce(sum(discount),0)::int as discounts
        from orders
        where status <> 'Cancelled'
        group by 1 order by 1 desc`);
      rows = (r.rows ?? r) as Record<string, unknown>[];
    } else if (report === "products") {
      const r = await db.execute(sql`
        select p.sku, p.name, p.price, p.sold_count, p.rating, p.review_count,
               coalesce(sum(v.stock),0)::int as stock
        from products p left join product_variants v on v.product_id = p.id
        group by p.id order by p.sold_count desc`);
      rows = (r.rows ?? r) as Record<string, unknown>[];
    } else if (report === "customers") {
      const r = await db.execute(sql`
        select u.email, u.name, u.phone, u.created_at::date as joined,
               count(o.id)::int as orders, coalesce(sum(o.total),0)::int as spend
        from users u left join orders o on o.user_id = u.id
        where u.role = 'customer'
        group by u.id order by spend desc`);
      rows = (r.rows ?? r) as Record<string, unknown>[];
    } else {
      const r = await db.execute(sql`
        select o.order_number, o.customer_name, o.email, o.status, o.payment_method,
               o.payment_status, o.total, o.discount, o.placed_at::date as placed
        from orders o order by o.placed_at desc`);
      rows = (r.rows ?? r) as Record<string, unknown>[];
    }

    return new NextResponse(csv(rows), {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="vinzola-${report}-${Date.now()}.csv"`,
      },
    });
  } catch (e) {
    console.error("export error", e);
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
