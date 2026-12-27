import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, payments, ORDER_STATUSES, type OrderStatus } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { Legend, LinkButton, Tag } from "@/components/ui";
import { formatDate, formatDateTime, formatINR, safeJson } from "@/lib/utils";
import { STATUS_TONE } from "@/components/orders/Status";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Order tracking" };

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getSessionUser();

  const rows = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  const order = rows[0];
  if (!order) notFound();

  // guests may only open their own order when the session matches
  if (user && order.userId && order.userId !== user.id && user.role !== "admin") notFound();
  if (!user && !order.userId) {
    /* guest order — allowed when opened from the lookup flow */
  }

  const [lines, pays] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
    db.select().from(payments).where(eq(payments.orderId, order.id)),
  ]);

  const address = safeJson<Record<string, string>>(order.address, {});
  const idx = ORDER_STATUSES.indexOf(order.status as OrderStatus);
  const cancelled = idx < 0;

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 md:px-8 md:py-14">
      <nav className="mb-6 flex items-center gap-2 legend">
        <Link href="/orders" className="hover:text-chalk">
          Orders
        </Link>
        <span>/</span>
        <span className="text-chalk">{order.orderNumber}</span>
      </nav>

      <header className="flex flex-wrap items-end justify-between gap-5 border-b border-line pb-6">
        <div>
          <Legend>Placed {formatDateTime(order.placedAt)}</Legend>
          <h1 className="display mt-3 text-[clamp(2rem,5.5vw,4rem)] text-chalk">
            {order.orderNumber}
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <Tag tone={STATUS_TONE[order.status] ?? "neutral"}>{order.status}</Tag>
          <span className="tnum display text-3xl text-chalk">{formatINR(order.total)}</span>
        </div>
      </header>

      {/* tracking timeline */}
      <section className="mt-8 border border-line">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <Legend>Order tracking</Legend>
          {order.trackingNumber && (
            <span className="tnum legend legend-light">
              {order.carrier} · {order.trackingNumber}
            </span>
          )}
        </div>
        <div className="overflow-x-auto p-5">
          <ol className="flex min-w-[720px] items-start justify-between gap-2">
            {ORDER_STATUSES.map((s, i) => {
              const done = !cancelled && i <= idx;
              const current = !cancelled && i === idx;
              return (
                <li key={s} className="relative flex flex-1 flex-col items-center text-center">
                  <span
                    className={`flex h-7 w-7 items-center justify-center border text-[10px] ${
                      current
                        ? "border-violet bg-violet text-white"
                        : done
                          ? "border-chalk bg-chalk text-ink"
                          : "border-line bg-raise text-dim"
                    }`}
                  >
                    {done ? "✓" : i + 1}
                  </span>
                  <span
                    className={`mt-3 text-[9px] uppercase tracking-[0.14em] ${
                      done ? "text-chalk" : "text-dim"
                    }`}
                  >
                    {s}
                  </span>
                  {i < ORDER_STATUSES.length - 1 && (
                    <span
                      className={`absolute left-1/2 top-3.5 h-px w-full ${
                        !cancelled && i < idx ? "bg-chalk" : "bg-line"
                      }`}
                    />
                  )}
                </li>
              );
            })}
          </ol>
          {cancelled && (
            <p className="mt-5 border border-alert/50 bg-alert/10 px-4 py-3 text-sm text-alert">
              This order is marked {order.status}. Contact the studio on WhatsApp if you need help.
            </p>
          )}
        </div>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="border border-line">
          <div className="border-b border-line px-5 py-3">
            <Legend>Items — {lines.length}</Legend>
          </div>
          <ul className="divide-y divide-line">
            {lines.map((l) => (
              <li key={l.id} className="flex items-center gap-4 px-5 py-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={l.image || "/images/prod-tee.jpg"}
                  alt=""
                  className="h-20 w-16 shrink-0 border border-line object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="display text-base text-chalk">{l.name}</p>
                  <p className="legend mt-1">
                    {[l.size, l.color, l.side !== "front" ? `print: ${l.side}` : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {l.artworkUrl && (
                    <a
                      href={l.artworkUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1.5 inline-block text-[10px] uppercase tracking-[0.16em] text-violet-2 hover:underline"
                    >
                      View submitted artwork
                    </a>
                  )}
                </div>
                <div className="text-right">
                  <p className="tnum text-sm text-chalk">{formatINR(l.total)}</p>
                  <p className="legend mt-1">qty {l.quantity}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="space-y-2 border-t border-line px-5 py-4 text-sm">
            <div className="flex justify-between">
              <span className="text-mute">Subtotal</span>
              <span className="tnum text-chalk">{formatINR(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-violet-2">
                <span>Discount {order.couponCode ? `(${order.couponCode})` : ""}</span>
                <span className="tnum">−{formatINR(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-mute">Delivery</span>
              <span className="tnum text-chalk">
                {order.shipping === 0 ? "FREE" : formatINR(order.shipping)}
              </span>
            </div>
            <div className="flex justify-between border-t border-line pt-3">
              <span className="legend">Total paid</span>
              <span className="tnum display text-2xl text-chalk">{formatINR(order.total)}</span>
            </div>
          </div>
        </section>

        <div className="space-y-6">
          <section className="plate p-5">
            <Legend className="block border-b border-line pb-3">Shipping address</Legend>
            <address className="mt-3 not-italic text-sm leading-relaxed text-mute">
              <span className="text-chalk">{address.fullName ?? order.customerName}</span>
              <br />
              {address.line1}
              {address.line2 ? (
                <>
                  <br />
                  {address.line2}
                </>
              ) : null}
              <br />
              {address.city}, {address.state} {address.postalCode}
              <br />
              {address.country ?? "India"}
              <br />
              <span className="tnum">{address.phone ?? order.phone}</span>
            </address>
          </section>

          <section className="plate p-5">
            <Legend className="block border-b border-line pb-3">Payment</Legend>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-mute">Method</dt>
                <dd className="capitalize text-chalk">{order.paymentMethod}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-mute">Status</dt>
                <dd className="capitalize text-chalk">{order.paymentStatus}</dd>
              </div>
              {pays.map((p) => (
                <div key={p.id} className="flex justify-between gap-3">
                  <dt className="text-mute">{p.provider} ref</dt>
                  <dd className="tnum truncate text-xs text-chalk">
                    {p.razorpayPaymentId ?? p.razorpayOrderId ?? "—"}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="plate p-5">
            <Legend className="block border-b border-line pb-3">Need help?</Legend>
            <p className="mt-3 text-sm text-mute">
              The studio answers on WhatsApp between 10:00 and 20:00 IST, Monday to Saturday.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <a
                href={`https://wa.me/919820000001?text=Hi%20VINZOLA%20CREATION%2C%20I%20need%20help%20with%20order%20${order.orderNumber}`}
                target="_blank"
                rel="noreferrer"
                className="border border-line py-2.5 text-center text-[11px] uppercase tracking-[0.16em] text-chalk transition-colors hover:border-chalk"
              >
                WhatsApp the studio
              </a>
              <LinkButton href="/orders" variant="outline" size="sm">
                Back to orders
              </LinkButton>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
