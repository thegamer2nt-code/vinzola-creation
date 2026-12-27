import { NextResponse } from "next/server";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  addresses,
  customDesigns,
  notifications,
  orderItems,
  orders,
  payments,
  returnRequests,
  users,
  wishlists,
} from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { listProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "auth" }, { status: 401 });

  const [profile, userOrders, addrs, notes, designs, wish] = await Promise.all([
    db.select().from(users).where(eq(users.id, user.id)).limit(1),
    db.select().from(orders).where(eq(orders.userId, user.id)).orderBy(desc(orders.placedAt)).limit(50),
    db.select().from(addresses).where(eq(addresses.userId, user.id)).orderBy(desc(addresses.isDefault)),
    db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, user.id))
      .orderBy(desc(notifications.createdAt))
      .limit(30),
    db
      .select()
      .from(customDesigns)
      .where(eq(customDesigns.userId, user.id))
      .orderBy(desc(customDesigns.updatedAt))
      .limit(30),
    db.select().from(wishlists).where(eq(wishlists.userId, user.id)),
  ]);

  const orderIds = userOrders.map((o) => o.id);
  const [items, pays, rets] = await Promise.all([
    orderIds.length
      ? db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds))
      : Promise.resolve([]),
    orderIds.length
      ? db.select().from(payments).where(inArray(payments.orderId, orderIds))
      : Promise.resolve([]),
    orderIds.length
      ? db.select().from(returnRequests).where(inArray(returnRequests.orderId, orderIds))
      : Promise.resolve([]),
  ]);

  const wishIds = wish.map((w) => w.productId);
  const wishProducts = wishIds.length
    ? await listProducts({ publishedOnly: false, limit: 100 })
    : [];
  const wishlist = wishProducts.filter((p) => wishIds.includes(p.id));

  return NextResponse.json({
    profile: {
      id: profile?.[0]?.id,
      name: profile?.[0]?.name,
      email: profile?.[0]?.email,
      phone: profile?.[0]?.phone,
      role: profile?.[0]?.role,
      createdAt: profile?.[0]?.createdAt,
    },
    orders: userOrders.map((o) => ({
      ...o,
      items: items.filter((i) => i.orderId === o.id),
    })),
    addresses: addrs,
    notifications: notes,
    designs: designs.map((d) => ({
      id: d.id,
      title: d.title,
      garment: d.garment,
      side: d.side,
      baseColor: d.baseColor,
      status: d.status,
      price: d.price,
      updatedAt: d.updatedAt,
      layers: d.layers,
    })),
    wishlist,
    payments: pays,
    returns: rets,
  });
}
