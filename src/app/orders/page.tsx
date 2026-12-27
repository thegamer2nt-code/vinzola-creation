import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq, and, ilike, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { Empty, Legend, LinkButton, Tag } from "@/components/ui";
import { formatDate, formatINR } from "@/lib/utils";
import { ORDER_STATUSES, type OrderStatus } from "@/db/schema";
import { STATUS_TONE, TrackingBar } from "@/components/orders/Status";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My Orders" };

async function lookupByNumber(orderNumber: string, email: string) {
  const rows = await db
    .select()
    .from(orders)
    .where(
      and(
        ilike(orders.orderNumber, orderNumber.trim()),
        ilike(orders.email, email.trim())
      )
    )
    .limit(5);
  return rows;
}

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; number?: string; email?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const user = await getSessionUser();

  let list: (typeof orders.$inferSelect)[] = [];
  let guestLookup: typeof list = [];

  if (user) {
    list = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, user.id))
      .orderBy(desc(orders.placedAt))
      .limit(60);
  } else if (sp.number && sp.email) {
    guestLookup = await lookupByNumber(sp.number, sp.email);
  }

  const ids = [...list, ...guestLookup].map((o) => o.id);
  const items = ids.length
    ? await db.select().from(orderItems).where(inArray(orderItems.orderId, ids))
    : [];

  const shown = user ? list : guestLookup;

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8 md:py-14">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <Legend>{user ? `Signed in as ${user.email}` : "Guest order lookup"}</Legend>
          <h1 className="display mt-3 text-[clamp(2.2rem,6vw,4.5rem)] text-chalk">My Orders</h1>
        </div>
        <Link href="/shop" className="legend legend-light hover:text-violet-2">
          Continue shopping →
        </Link>
      </header>

      {sp.success && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-[#3ddc97]/40 bg-[#3ddc97]/10 px-5 py-4">
          <div>
            <p className="display text-lg text-chalk">Order confirmed</p>
            <p className="legend mt-1 text-[#3ddc97]">
              Reference {sp.success} — a confirmation has been logged to your notifications.
            </p>
          </div>
          <span className="lamp" />
        </div>
      )}
      {sp.error && (
        <div className="mt-6 border border-alert/50 bg-alert/10 px-5 py-4 text-sm text-alert">
          {sp.error === "google"
            ? "Google sign-in failed or was cancelled."
            : "This account has been disabled."}
        </div>
      )}

      {!user && (
        <form method="get" className="plate mt-6 grid gap-4 p-5 md:grid-cols-[1fr_1fr_auto]">
          <label className="block">
            <span className="legend mb-1.5 block">Order number</span>
            <input
              name="number"
              defaultValue={sp.number ?? ""}
              placeholder="VC-XXXXXXX"
              className="field tnum"
              required
            />
          </label>
          <label className="block">
            <span className="legend mb-1.5 block">Email used at checkout</span>
            <input name="email" type="email" defaultValue={sp.email ?? ""} placeholder="you@example.com" className="field" required />
          </label>
          <button
            type="submit"
            className="self-end border border-chalk bg-chalk px-6 py-3 text-[11px] uppercase tracking-[0.18em] text-ink"
          >
            Track order
          </button>
        </form>
      )}

      {!user && !sp.number && (
        <div className="mt-8">
          <Empty
            title="Sign in to see your orders"
            hint="Or track a single order with the form above using the reference from your confirmation email."
            action={
              <div className="flex gap-3">
                <LinkButton href="/login" size="sm">
                  Sign in
                </LinkButton>
                <LinkButton href="/register" size="sm" variant="outline">
                  Create account
                </LinkButton>
              </div>
            }
          />
        </div>
      )}

      {shown.length === 0 && (user || (sp.number && sp.email)) && (
        <div className="mt-8">
          <Empty
            title={user ? "No orders yet" : "No order found for those details"}
            hint={
              user
                ? "Your first piece is one click away — the Oversized Collection is the usual starting point."
                : "Check the reference and email, then try again."
            }
            action={<LinkButton href="/shop">Explore Collection</LinkButton>}
          />
        </div>
      )}

      <div className="mt-8 space-y-4">
        {shown.map((o) => {
          const lines = items.filter((i) => i.orderId === o.id);
          return (
            <article key={o.id} className="plate">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-4">
                <div className="flex flex-wrap items-center gap-5">
                  <div>
                    <span className="legend">Order</span>
                    <p className="tnum display text-lg text-chalk">{o.orderNumber}</p>
                  </div>
                  <div>
                    <span className="legend">Placed</span>
                    <p className="tnum mt-0.5 text-sm text-mute">{formatDate(o.placedAt)}</p>
                  </div>
                  <div>
                    <span className="legend">Payment</span>
                    <p className="mt-0.5 text-sm capitalize text-mute">
                      {o.paymentMethod} · {o.paymentStatus}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Tag tone={STATUS_TONE[o.status] ?? "neutral"}>{o.status}</Tag>
                  <span className="tnum display text-xl text-chalk">{formatINR(o.total)}</span>
                </div>
              </div>

              <div className="px-5 py-4">
                <ul className="mb-4 flex flex-wrap gap-4">
                  {lines.map((l) => (
                    <li key={l.id} className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={l.image || "/images/prod-tee.jpg"}
                        alt=""
                        className="h-14 w-12 border border-line object-cover"
                      />
                      <div>
                        <p className="text-sm text-chalk">{l.name}</p>
                        <p className="legend mt-1">
                          {[l.size, l.color, `×${l.quantity}`].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
                <TrackingBar status={o.status} />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <span className="legend">
                    {ORDER_STATUSES.indexOf(o.status as OrderStatus) >= 0
                      ? `${ORDER_STATUSES.indexOf(o.status as OrderStatus) + 1} of ${ORDER_STATUSES.length} — ${o.status}`
                      : o.status}
                  </span>
                  <Link
                    href={`/orders/${o.id}`}
                    className="border border-line px-4 py-2 text-[10px] uppercase tracking-[0.18em] text-chalk transition-colors hover:border-chalk"
                  >
                    Track &amp; details
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
