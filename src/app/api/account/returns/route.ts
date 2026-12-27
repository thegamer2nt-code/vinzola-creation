import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { notifications, orders, returnRequests } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "auth" }, { status: 401 });

  const { orderId, reason } = await req.json();
  if (!orderId || !String(reason ?? "").trim())
    return NextResponse.json({ error: "Choose a reason" }, { status: 400 });

  const rows = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, String(orderId)), eq(orders.userId, user.id)))
    .limit(1);
  if (!rows[0]) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  const open = await db
    .select({ id: returnRequests.id })
    .from(returnRequests)
    .where(and(eq(returnRequests.orderId, String(orderId)), eq(returnRequests.status, "requested")))
    .limit(1);
  if (open[0])
    return NextResponse.json(
      { error: "A return request is already open for this order" },
      { status: 409 }
    );

  await db.insert(returnRequests).values({
    orderId: String(orderId),
    userId: user.id,
    reason: String(reason).slice(0, 400),
    status: "requested",
  });

  await db.insert(notifications).values({
    userId: user.id,
    title: "Return requested",
    body: `We received your return request for order ${rows[0].orderNumber}. The studio will confirm within 24 hours.`,
    type: "return",
    href: "/orders",
  });

  return NextResponse.json({ ok: true });
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "auth" }, { status: 401 });
  const rows = await db
    .select()
    .from(returnRequests)
    .where(eq(returnRequests.userId, user.id))
    .orderBy(sql`${returnRequests.createdAt} desc`)
    .limit(50);
  return NextResponse.json({ items: rows });
}
