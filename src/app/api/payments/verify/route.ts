import { NextRequest, NextResponse } from "next/server";
import { createHmac } from "crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { orders, payments } from "@/db/schema";
import { RAZORPAY_ENV } from "@/app/api/checkout/route";

export const dynamic = "force-dynamic";

/**
 * Server-side Razorpay signature verification.
 * signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret)
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const orderId = String(body.orderId ?? "");
    const razorpayOrderId = String(body.razorpay_order_id ?? "");
    const razorpayPaymentId = String(body.razorpay_payment_id ?? "");
    const signature = String(body.razorpay_signature ?? "");

    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !signature) {
      return NextResponse.json({ error: "Missing payment payload" }, { status: 400 });
    }
    if (!RAZORPAY_ENV.keySecret) {
      return NextResponse.json({ error: "Payment keys not configured" }, { status: 503 });
    }

    const expected = createHmac("sha256", RAZORPAY_ENV.keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest("hex");

    const valid =
      expected.length === signature.length &&
      Buffer.from(expected).equals(Buffer.from(signature));

    const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    if (!valid) {
      await db
        .update(payments)
        .set({ status: "failed", razorpayPaymentId, signature })
        .where(and(eq(payments.orderId, orderId), eq(payments.provider, "razorpay")));
      await db
        .update(orders)
        .set({ paymentStatus: "failed", updatedAt: new Date() })
        .where(eq(orders.id, orderId));
      return NextResponse.json({ error: "Signature verification failed" }, { status: 400 });
    }

    await db
      .update(payments)
      .set({ status: "captured", razorpayPaymentId, signature })
      .where(and(eq(payments.orderId, orderId), eq(payments.provider, "razorpay")));

    await db
      .update(orders)
      .set({
        paymentStatus: "captured",
        status: "Confirmed",
        updatedAt: new Date(),
      })
      .where(eq(orders.id, orderId));

    return NextResponse.json({ ok: true, orderNumber: order.orderNumber });
  } catch (e) {
    console.error("payment verify error", e);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
