import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  cartItems,
  carts,
  coupons,
  inventory,
  orders,
  orderItems,
  payments,
  productVariants,
} from "@/db/schema";
import { ensureCart, getCartLines } from "@/lib/cart";
import { getSessionUser } from "@/lib/auth";
import {
  discountFromCoupon,
  isValidEmail,
  orderNumber,
  shippingFor,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

export const RAZORPAY_ENV = {
  keyId: process.env.RAZORPAY_KEY_ID ?? "",
  keySecret: process.env.RAZORPAY_KEY_SECRET ?? "",
};

function requireAddress(a: Record<string, string>) {
  const required = ["fullName", "phone", "line1", "city", "state", "postalCode"];
  const missing = required.filter((k) => !String(a?.[k] ?? "").trim());
  return missing;
}

async function createRazorpayOrder(amountPaise: number, receipt: string) {
  const auth = Buffer.from(`${RAZORPAY_ENV.keyId}:${RAZORPAY_ENV.keySecret}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      authorization: `Basic ${auth}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: "INR",
      receipt,
      notes: { brand: "VINZOLA CREATION" },
    }),
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Razorpay order failed: ${res.status} ${text.slice(0, 200)}`);
  }
  return res.json();
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const address = (body.address ?? {}) as Record<string, string>;
    const missing = requireAddress(address);
    if (missing.length) {
      return NextResponse.json(
        { error: `Complete: ${missing.join(", ")}` },
        { status: 400 }
      );
    }
    if (!isValidEmail(String(body.email ?? ""))) {
      return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
    }
    if (!/^[+\d][\d\s-]{7,15}$/.test(String(address.phone ?? "").trim())) {
      return NextResponse.json({ error: "Enter a valid phone number" }, { status: 400 });
    }
    if (!/^\d{6}$/.test(String(address.postalCode).trim())) {
      return NextResponse.json({ error: "PIN code must be 6 digits" }, { status: 400 });
    }

    const paymentMethod = body.paymentMethod === "razorpay" ? "razorpay" : "cod";
    const user = await getSessionUser();
    const cart = await ensureCart();
    const lines = await getCartLines(cart.id);

    if (!lines.length) {
      return NextResponse.json({ error: "Your cart is empty" }, { status: 400 });
    }

    // every amount is recomputed server-side — the client is never trusted
    const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);

    let discount = 0;
    let couponCode: string | null = null;
    const code = String(body.couponCode ?? cart.couponCode ?? "").trim().toUpperCase();
    if (code) {
      const rows = await db.select().from(coupons).where(eq(coupons.code, code)).limit(1);
      const c = rows[0];
      const now = new Date();
      const valid =
        c &&
        c.isActive &&
        subtotal >= c.minOrder &&
        (!c.startsAt || c.startsAt <= now) &&
        (!c.endsAt || c.endsAt >= now) &&
        (c.maxUses === 0 || c.usedCount < c.maxUses);
      if (valid && c) {
        discount = discountFromCoupon(subtotal, c.type, c.value, c.maxDiscount);
        couponCode = c.code;
      } else if (c) {
        return NextResponse.json(
          { error: `Coupon ${code} is not applicable to this order` },
          { status: 400 }
        );
      }
    }

    const payable = Math.max(0, subtotal - discount);
    const shipping = shippingFor(payable);
    const total = payable + shipping;

    // validate + reserve stock
    for (const line of lines) {
      if (line.variantId) {
        const v = await db
          .select()
          .from(productVariants)
          .where(eq(productVariants.id, line.variantId))
          .limit(1);
        if (!v[0]) return NextResponse.json({ error: "A selected item is unavailable" }, { status: 409 });
        if (v[0].stock < line.quantity) {
          return NextResponse.json(
            { error: `Only ${v[0].stock} left for ${line.name} (${line.size})` },
            { status: 409 }
          );
        }
      }
    }

    const rzpEnabled = Boolean(RAZORPAY_ENV.keyId && RAZORPAY_ENV.keySecret);
    if (paymentMethod === "razorpay" && !rzpEnabled) {
      return NextResponse.json(
        { error: "Online payments are not configured — choose Cash on Delivery" },
        { status: 503 }
      );
    }

    const number = orderNumber();
    const created = await db.transaction(async (tx) => {
      const [order] = await tx
        .insert(orders)
        .values({
          orderNumber: number,
          userId: user?.id ?? null,
          email: String(body.email),
          customerName: String(address.fullName),
          phone: String(address.phone),
          address: {
            fullName: address.fullName,
            phone: address.phone,
            line1: address.line1,
            line2: address.line2 ?? "",
            city: address.city,
            state: address.state,
            postalCode: address.postalCode,
            country: address.country ?? "India",
          },
          subtotal,
          discount,
          shipping,
          total,
          couponCode,
          paymentMethod,
          paymentStatus: paymentMethod === "cod" ? "pending" : "created",
          status: "Pending",
          notes: String(body.notes ?? "").slice(0, 500),
        })
        .returning();

      for (const line of lines) {
        await tx.insert(orderItems).values({
          orderId: order.id,
          productId: line.productId,
          designId: line.designId,
          name: line.name,
          size: line.size,
          color: line.color,
          image: line.image,
          quantity: line.quantity,
          unitPrice: line.unitPrice,
          total: line.unitPrice * line.quantity,
          side: line.side,
        });

        if (line.variantId) {
          await tx
            .update(productVariants)
            .set({ stock: sql`${productVariants.stock} - ${line.quantity}` })
            .where(eq(productVariants.id, line.variantId));
          await tx.insert(inventory).values({
            variantId: line.variantId,
            change: -line.quantity,
            reason: `order ${number}`,
            actorId: user?.id ?? null,
          });
        }
      }

      if (couponCode) {
        await tx
          .update(coupons)
          .set({ usedCount: sql`${coupons.usedCount} + 1` })
          .where(eq(coupons.code, couponCode));
      }

      await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id));
      await tx.update(carts).set({ couponCode: null }).where(eq(carts.id, cart.id));
      return order;
    });

    let razorpay: null | { keyId: string; orderId: string; amount: number } = null;
    if (paymentMethod === "razorpay") {
      try {
        const rzp = await createRazorpayOrder(total * 100, number);
        await db.insert(payments).values({
          orderId: created.id,
          provider: "razorpay",
          razorpayOrderId: rzp.id,
          amount: total,
          status: "created",
        });
        razorpay = { keyId: RAZORPAY_ENV.keyId, orderId: rzp.id, amount: total * 100 };
      } catch (e) {
        await db
          .update(orders)
          .set({ notes: `payment gateway error: ${(e as Error).message.slice(0, 180)}` })
          .where(eq(orders.id, created.id));
        return NextResponse.json(
          { error: "Could not start online payment — try Cash on Delivery" },
          { status: 502 }
        );
      }
    } else {
      await db.insert(payments).values({
        orderId: created.id,
        provider: "cod",
        amount: total,
        status: "pending",
      });
    }

    return NextResponse.json({
      orderId: created.id,
      orderNumber: created.orderNumber,
      total,
      paymentMethod,
      razorpay,
    });
  } catch (e) {
    console.error("checkout error", e);
    return NextResponse.json({ error: "Checkout failed — please retry" }, { status: 500 });
  }
}


