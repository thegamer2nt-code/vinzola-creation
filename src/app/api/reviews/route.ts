import { NextRequest, NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, reviews } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const productId = String(body.productId ?? "");
    const rating = Number(body.rating);
    const title = String(body.title ?? "").slice(0, 90);
    const text = String(body.body ?? "").slice(0, 700);

    if (!productId || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Choose a rating between 1 and 5" }, { status: 400 });
    }
    if (text.trim().length < 10) {
      return NextResponse.json({ error: "Write at least a sentence" }, { status: 400 });
    }

    const product = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);
    if (!product[0]) return NextResponse.json({ error: "Product not found" }, { status: 404 });

    const user = await getSessionUser();
    const author = user?.name?.trim() || String(body.name ?? "").trim().slice(0, 40) || "Guest";

    await db.insert(reviews).values({
      productId,
      userId: user?.id ?? null,
      author,
      rating,
      title,
      body: text,
      isApproved: true,
    });

    const stats = await db
      .select({
        avg: sql<string>`coalesce(avg(${reviews.rating}),0)`,
        count: sql<string>`count(*)::int`,
      })
      .from(reviews)
      .where(eq(reviews.productId, productId));

    await db
      .update(products)
      .set({
        rating: Math.round(Number(stats[0]?.avg ?? 0)),
        reviewCount: Number(stats[0]?.count ?? 0),
      })
      .where(eq(products.id, productId));

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not submit review" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const productId = req.nextUrl.searchParams.get("productId");
  if (!productId) return NextResponse.json({ items: [] });
  const rows = await db
    .select()
    .from(reviews)
    .where(eq(reviews.productId, productId))
    .orderBy(desc(reviews.createdAt))
    .limit(50);
  return NextResponse.json({ items: rows });
}
