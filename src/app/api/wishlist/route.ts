import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { wishlists, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { CART_COOKIE, ensureCart } from "@/lib/cart";
import { listProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    const cart = await ensureCart();
    return NextResponse.json({ items: [], requiresAuth: true, cartId: cart.id });
  }
  const rows = await db.select().from(wishlists).where(eq(wishlists.userId, user.id));
  const ids = rows.map((r) => r.productId);
  const products = ids.length ? await listProducts({ publishedOnly: true, limit: 100 }) : [];
  return NextResponse.json({
    items: products.filter((p) => ids.includes(p.id)),
    requiresAuth: false,
  });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "auth" }, { status: 401 });
  const { productId } = await req.json();
  if (!productId) return NextResponse.json({ error: "Missing product" }, { status: 400 });

  const existing = await db
    .select()
    .from(wishlists)
    .where(and(eq(wishlists.userId, user.id), eq(wishlists.productId, String(productId))));
  if (existing[0]) {
    await db.delete(wishlists).where(eq(wishlists.id, existing[0].id));
    return NextResponse.json({ active: false });
  }
  await db.insert(wishlists).values({ userId: user.id, productId: String(productId) });
  return NextResponse.json({ active: true });
}
