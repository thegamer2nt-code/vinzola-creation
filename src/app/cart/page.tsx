"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2, ArrowRight, ShieldCheck, Truck } from "lucide-react";
import { useStore } from "@/components/providers";
import { Empty, Legend, LinkButton } from "@/components/ui";
import { FREE_SHIPPING_OVER, formatINR } from "@/lib/utils";

export default function CartPage() {
  const { items, subtotal, count, update, remove, couponCode, loading, applyCoupon, toast } =
    useStore();
  const remaining = Math.max(0, FREE_SHIPPING_OVER - subtotal);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_OVER ? 0 : 99;

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8 md:py-14">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <Legend>Bag — {String(count).padStart(2, "0")} items</Legend>
          <h1 className="display mt-3 text-[clamp(2.2rem,6vw,4.5rem)] text-chalk">Your Cart</h1>
        </div>
        <Link href="/shop" className="legend legend-light hover:text-violet-2">
          Continue shopping →
        </Link>
      </header>

      {loading ? (
        <div className="legend py-20 text-center">Loading your cart…</div>
      ) : items.length === 0 ? (
        <div className="mt-10">
          <Empty
            title="Your cart is empty"
            hint="Nothing in here yet. Start with the Oversized Collection — it is what everyone else did."
            action={
              <LinkButton href="/shop">Explore Collection</LinkButton>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div className="border border-line">
            <div className="hidden grid-cols-[1fr_120px_120px_40px] gap-4 border-b border-line px-5 py-3 md:grid">
              {["Item", "Quantity", "Total", ""].map((h) => (
                <span key={h} className="legend">
                  {h}
                </span>
              ))}
            </div>
            <ul className="divide-y divide-line">
              {items.map((it) => (
                <li
                  key={it.id}
                  className="grid grid-cols-1 gap-4 px-5 py-5 md:grid-cols-[1fr_120px_120px_40px] md:items-center"
                >
                  <div className="flex gap-4">
                    <div className="relative h-24 w-20 shrink-0 overflow-hidden border border-line bg-raise">
                      <Image
                        src={it.image || "/images/prod-tee.jpg"}
                        alt={it.name}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      {it.slug ? (
                        <Link
                          href={`/product/${it.slug}`}
                          className="display text-base text-chalk hover:text-violet-2"
                        >
                          {it.name}
                        </Link>
                      ) : (
                        <p className="display text-base text-chalk">{it.name}</p>
                      )}
                      <p className="legend mt-1.5">
                        {[it.size, it.color, it.side !== "front" ? it.side : null]
                          .filter(Boolean)
                          .join(" / ") || "Custom piece"}
                      </p>
                      {it.designId && (
                        <Link
                          href="/custom"
                          className="mt-1.5 inline-block text-[10px] uppercase tracking-[0.16em] text-violet-2 hover:underline"
                        >
                          Custom design · edit in studio
                        </Link>
                      )}
                      <p className="tnum mt-2 text-sm text-mute">
                        {formatINR(it.unitPrice)} each
                      </p>
                      {it.stock !== null && it.stock < it.quantity && (
                        <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-alert">
                          Only {it.stock} left in stock
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center border border-line md:w-[110px]">
                    <button
                      onClick={() => update(it.id, it.quantity - 1)}
                      aria-label="Decrease"
                      className="px-3 py-2 text-mute hover:text-chalk"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="tnum flex-1 text-center text-sm text-chalk">{it.quantity}</span>
                    <button
                      onClick={() => update(it.id, it.quantity + 1)}
                      aria-label="Increase"
                      className="px-3 py-2 text-mute hover:text-chalk"
                    >
                      <Plus size={13} />
                    </button>
                  </div>

                  <span className="tnum text-base text-chalk">
                    {formatINR(it.unitPrice * it.quantity)}
                  </span>

                  <button
                    onClick={() => remove(it.id)}
                    aria-label={`Remove ${it.name}`}
                    className="justify-self-start text-dim transition-colors hover:text-alert md:justify-self-end"
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="plate p-5">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <Legend>Order summary</Legend>
                <span className="legend tnum">{count} units</span>
              </div>

              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-mute">Subtotal</dt>
                  <dd className="tnum text-chalk">{formatINR(subtotal)}</dd>
                </div>
                {couponCode && (
                  <div className="flex justify-between text-violet-2">
                    <dt>Coupon {couponCode}</dt>
                    <dd className="tnum">applied</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-mute">Shipping</dt>
                  <dd className="tnum text-chalk">
                    {shipping === 0 ? "FREE" : formatINR(shipping)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-line pt-3">
                  <dt className="legend">Estimated total</dt>
                  <dd className="tnum display text-2xl text-chalk">
                    {formatINR(subtotal + shipping)}
                  </dd>
                </div>
              </dl>

              {remaining > 0 && (
                <div className="mt-4 border border-line bg-raise p-3">
                  <p className="text-xs text-mute">
                    Add <span className="tnum text-chalk">{formatINR(remaining)}</span> more for
                    free shipping.
                  </p>
                  <div className="mt-2 h-1 w-full bg-panel">
                    <div
                      className="h-full bg-violet transition-all duration-500"
                      style={{
                        width: `${Math.min(100, (subtotal / FREE_SHIPPING_OVER) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              <LinkButton href="/checkout" size="lg" className="mt-5 w-full">
                Secure checkout <ArrowRight size={15} />
              </LinkButton>
              <LinkButton href="/shop" variant="outline" size="sm" className="mt-3 w-full">
                Keep shopping
              </LinkButton>

              <ul className="mt-5 space-y-2 border-t border-line pt-4">
                {[
                  [ShieldCheck, "UPI · Cards · Net banking · COD"],
                  [Truck, "Dispatched in 48 hours from Mumbai"],
                ].map(([Icon, text], i) => {
                  const I = Icon as typeof ShieldCheck;
                  return (
                    <li key={i} className="flex items-center gap-2.5 text-[11px] text-mute">
                      <I size={13} className="shrink-0 text-violet-2" />
                      {text as string}
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
