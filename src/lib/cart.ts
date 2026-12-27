import { and, eq, inArray } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { cartItems, carts, products } from "@/db/schema";

export const CART_COOKIE = "vc_sid";

export async function getSessionId(): Promise<string | null> {
  const store = await cookies();
  return store.get(CART_COOKIE)?.value ?? null;
}

export function newSessionId() {
  return `s_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

export async function resolveCart() {
  const store = await cookies();
  const sid = store.get(CART_COOKIE)?.value ?? null;
  const userId = store.get("vc_uid")?.value ?? null;
  return { sid, userId };
}

/** Finds (or lazily creates) the cart row for this visitor. */
export async function ensureCart() {
  const store = await cookies();
  let sid = store.get(CART_COOKIE)?.value ?? null;

  if (sid) {
    const existing = await db.select().from(carts).where(eq(carts.sessionId, sid)).limit(1);
    if (existing[0]) return existing[0];
  }
  if (!sid) {
    sid = newSessionId();
    store.set(CART_COOKIE, sid, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  const inserted = await db.insert(carts).values({ sessionId: sid }).returning();
  return inserted[0]!;
}

export async function attachCartToUser(userId: string) {
  const store = await cookies();
  const sid = store.get(CART_COOKIE)?.value ?? null;
  const userCarts = await db.select().from(carts).where(eq(carts.userId, userId));
  const guestCart = sid
    ? (await db.select().from(carts).where(eq(carts.sessionId, sid)).limit(1))[0]
    : null;
  const target = userCarts[0] ?? null;

  if (guestCart && target && guestCart.id !== target.id) {
    const items = await db.select().from(cartItems).where(eq(cartItems.cartId, guestCart.id));
    if (items.length) {
      const existing = await db.select().from(cartItems).where(eq(cartItems.cartId, target.id));
      for (const it of items) {
        const clash = existing.find(
          (e) => e.productId === it.productId && e.variantId === it.variantId && e.size === it.size
        );
        if (clash) {
          await db
            .update(cartItems)
            .set({ quantity: clash.quantity + it.quantity })
            .where(eq(cartItems.id, clash.id));
        } else {
          await db.update(cartItems).set({ cartId: target.id }).where(eq(cartItems.id, it.id));
        }
      }
    }
    await db.delete(carts).where(eq(carts.id, guestCart.id));
  } else if (!target && guestCart) {
    await db.update(carts).set({ userId }).where(eq(carts.id, guestCart.id));
  } else if (target) {
    store.set(CART_COOKIE, target.sessionId ?? newSessionId(), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
}

export type CartLine = {
  id: string;
  productId: string | null;
  variantId: string | null;
  designId: string | null;
  name: string;
  size: string;
  color: string;
  image: string;
  unitPrice: number;
  quantity: number;
  side: string;
  slug: string | null;
  stock: number | null;
};

export async function getCartLines(cartId: string): Promise<CartLine[]> {
  const rows = await db
    .select({
      item: cartItems,
      slug: products.slug,
      stock: products.isPublished,
    })
    .from(cartItems)
    .leftJoin(products, eq(cartItems.productId, products.id))
    .where(eq(cartItems.cartId, cartId));

  const variantIds = rows.map((r) => r.item.variantId).filter(Boolean) as string[];
  const variantStock = new Map<string, number>();
  if (variantIds.length) {
    const { productVariants } = await import("@/db/schema");
    const vs = await db
      .select()
      .from(productVariants)
      .where(inArray(productVariants.id, variantIds));
    for (const v of vs) variantStock.set(v.id, v.stock);
  }

  return rows.map((r) => ({
    id: r.item.id,
    productId: r.item.productId,
    variantId: r.item.variantId,
    designId: r.item.designId,
    name: r.item.name,
    size: r.item.size ?? "",
    color: r.item.color ?? "",
    image: r.item.image ?? "",
    unitPrice: r.item.unitPrice,
    quantity: r.item.quantity,
    side: r.item.side ?? "front",
    slug: r.slug ?? null,
    stock: r.item.variantId ? (variantStock.get(r.item.variantId) ?? null) : null,
  }));
}

export async function cartSummary(cartId: string) {
  const lines = await getCartLines(cartId);
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  return { lines, subtotal, count };
}

export async function addToCart(input: {
  productId?: string | null;
  variantId?: string | null;
  designId?: string | null;
  name: string;
  size?: string;
  color?: string;
  image?: string;
  unitPrice: number;
  quantity?: number;
  side?: string;
}) {
  const cart = await ensureCart();
  const size = input.size ?? "";
  const color = input.color ?? "";

  const existing = await db
    .select()
    .from(cartItems)
    .where(
      and(
        eq(cartItems.cartId, cart.id),
        input.variantId
          ? eq(cartItems.variantId, input.variantId)
          : eq(cartItems.name, input.name)
      )
    );

  const match = existing.find(
    (e) => e.size === size && e.color === color && (e.designId ?? null) === (input.designId ?? null)
  );
  if (match) {
    await db
      .update(cartItems)
      .set({ quantity: match.quantity + (input.quantity ?? 1) })
      .where(eq(cartItems.id, match.id));
  } else {
    await db.insert(cartItems).values({
      cartId: cart.id,
      productId: input.productId ?? null,
      variantId: input.variantId ?? null,
      designId: input.designId ?? null,
      name: input.name,
      size,
      color,
      image: input.image ?? "",
      unitPrice: Math.round(input.unitPrice),
      quantity: input.quantity ?? 1,
      side: input.side ?? "front",
    });
  }
  await db.update(carts).set({ updatedAt: new Date() }).where(eq(carts.id, cart.id));
  return cartSummary(cart.id);
}

export async function setCartQuantity(itemId: string, quantity: number) {
  const cart = await ensureCart();
  if (quantity <= 0) {
    await db
      .delete(cartItems)
      .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)));
  } else {
    await db
      .update(cartItems)
      .set({ quantity: Math.min(99, quantity) })
      .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)));
  }
  return cartSummary(cart.id);
}

export async function clearCart() {
  const cart = await ensureCart();
  await db.delete(cartItems).where(eq(cartItems.cartId, cart.id));
  await db.update(carts).set({ couponCode: null }).where(eq(carts.id, cart.id));
}

export async function setCoupon(code: string | null) {
  const cart = await ensureCart();
  await db.update(carts).set({ couponCode: code }).where(eq(carts.id, cart.id));
  return cart;
}
