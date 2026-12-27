import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { cartItems } from "@/db/schema";
import { addToCart, ensureCart, getCartLines, setCartQuantity } from "@/lib/cart";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cart = await ensureCart();
    const lines = await getCartLines(cart.id);
    const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
    return NextResponse.json({
      items: lines,
      subtotal,
      count: lines.reduce((s, l) => s + l.quantity, 0),
      couponCode: cart.couponCode ?? null,
    });
  } catch (e) {
    return NextResponse.json({ error: "Could not load cart" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name ?? "").slice(0, 160);
    const price = Number(body.unitPrice);
    if (!name || !Number.isFinite(price) || price < 0) {
      return NextResponse.json({ error: "Invalid item" }, { status: 400 });
    }
    const qty = Math.max(1, Math.min(99, Number(body.quantity ?? 1)));
    const result = await addToCart({
      productId: body.productId ? String(body.productId) : null,
      variantId: body.variantId ? String(body.variantId) : null,
      designId: body.designId ? String(body.designId) : null,
      name,
      size: body.size ? String(body.size).slice(0, 12) : "",
      color: body.color ? String(body.color).slice(0, 40) : "",
      image: body.image ? String(body.image).slice(0, 300) : "",
      unitPrice: Math.round(price),
      quantity: qty,
      side: body.side === "back" ? "back" : "front",
    });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Could not add to cart" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const id = String(body.id ?? "");
    if (!id) return NextResponse.json({ error: "Missing item" }, { status: 400 });
    const result = await setCartQuantity(id, Number(body.quantity ?? 1));
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Could not update cart" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing item" }, { status: 400 });
    const cart = await ensureCart();
    await db
      .delete(cartItems)
      .where(and(eq(cartItems.id, id), eq(cartItems.cartId, cart.id)));
    const lines = await getCartLines(cart.id);
    return NextResponse.json({
      items: lines,
      subtotal: lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0),
      count: lines.reduce((s, l) => s + l.quantity, 0),
    });
  } catch {
    return NextResponse.json({ error: "Could not remove item" }, { status: 500 });
  }
}
