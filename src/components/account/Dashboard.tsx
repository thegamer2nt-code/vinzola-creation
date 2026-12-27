"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  User,
  Package,
  MapPin,
  Heart,
  Palette,
  CreditCard,
  RotateCcw,
  Bell,
  Settings,
  LogOut,
  Truck,
  Plus,
  Trash2,
} from "lucide-react";
import { useStore } from "@/components/providers";
import { Empty, Legend, LinkButton, Tag } from "@/components/ui";
import { STATUS_TONE, TrackingBar } from "@/components/orders/Status";
import { cn, formatDate, formatDateTime, formatINR } from "@/lib/utils";

type Overview = {
  profile: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    role: string;
    createdAt: string;
  };
  orders: {
    id: string;
    orderNumber: string;
    status: string;
    total: number;
    placedAt: string;
    paymentMethod: string;
    paymentStatus: string;
    items: { id: string; name: string; image: string; quantity: number; size: string; color: string }[];
  }[];
  addresses: {
    id: string;
    label: string;
    fullName: string;
    phone: string;
    line1: string;
    line2: string;
    city: string;
    state: string;
    postalCode: string;
    isDefault: boolean;
  }[];
  notifications: { id: string; title: string; body: string; type: string; isRead: boolean; createdAt: string }[];
  designs: {
    id: string;
    title: string;
    garment: string;
    side: string;
    baseColor: string;
    status: string;
    price: number;
    updatedAt: string;
    layers: unknown;
  }[];
  wishlist: { id: string; slug: string; name: string; price: number; image: string }[];
  payments: { id: string; orderId: string; provider: string; amount: number; status: string; razorpayPaymentId: string | null; createdAt: string }[];
  returns: { id: string; orderId: string; reason: string; status: string; createdAt: string }[];
};

const NAV = [
  ["profile", "My Profile", User],
  ["orders", "My Orders", Package],
  ["tracking", "Order Tracking", Truck],
  ["wishlist", "Wishlist", Heart],
  ["designs", "Saved Designs", Palette],
  ["addresses", "My Addresses", MapPin],
  ["payments", "Payment History", CreditCard],
  ["returns", "Return Requests", RotateCcw],
  ["notifications", "Notifications", Bell],
  ["settings", "Account Settings", Settings],
] as const;

export function AccountDashboard({
  initialTab = "profile",
}: {
  initialTab?: (typeof NAV)[number][0];
} = {}) {
  const router = useRouter();
  const { toast, wishlist, refresh } = useStore();
  const [tab, setTab] = useState<(typeof NAV)[number][0]>(initialTab);
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [addrOpen, setAddrOpen] = useState(false);
  const [addr, setAddr] = useState({
    label: "Home",
    fullName: "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
    isDefault: true,
  });

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/account/overview", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login?next=/account");
        return;
      }
      const json = await res.json();
      setData(json);
      setAddr((a) => ({
        ...a,
        fullName: json.profile?.name ?? "",
        phone: json.profile?.phone ?? "",
      }));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function logout() {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    await refresh();
    router.push("/");
    router.refresh();
  }

  async function saveAddress(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/account/addresses", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(addr),
    });
    const d = await res.json();
    if (!res.ok) return toast(d.error ?? "Could not save address", "err");
    toast("Address saved");
    setAddrOpen(false);
    void load();
  }

  async function deleteAddress(id: string) {
    await fetch(`/api/account/addresses?id=${id}`, { method: "DELETE" });
    toast("Address removed");
    void load();
  }

  async function requestReturn(orderId: string) {
    const reason = window.prompt("Why are you returning this order?");
    if (!reason) return;
    const res = await fetch("/api/account/returns", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderId, reason }),
    });
    const d = await res.json();
    if (!res.ok) return toast(d.error ?? "Could not open a return", "err");
    toast("Return request submitted");
    void load();
  }

  if (loading || !data) {
    return (
      <div className="legend flex items-center justify-center gap-3 py-24">
        <span className="lamp" /> Loading your account…
      </div>
    );
  }

  const unread = data.notifications.filter((n) => !n.isRead).length;

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[230px_1fr]">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <nav className="border border-line">
          {NAV.map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                "flex w-full items-center gap-3 border-b border-line-soft px-4 py-3 text-left text-[12px] uppercase tracking-[0.12em] transition-colors",
                tab === key ? "bg-raise text-chalk" : "text-mute hover:text-chalk"
              )}
            >
              <Icon size={14} className={tab === key ? "text-violet-2" : "text-dim"} />
              <span className="flex-1">{label}</span>
              {key === "notifications" && unread > 0 && (
                <span className="tnum flex h-4 min-w-4 items-center justify-center bg-violet px-1 text-[9px] text-white">
                  {unread}
                </span>
              )}
            </button>
          ))}
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-[12px] uppercase tracking-[0.12em] text-alert transition-colors hover:bg-alert/10"
          >
            <LogOut size={14} /> Logout
          </button>
        </nav>
        <div className="plate mt-4 p-4">
          <Legend>Member since</Legend>
          <p className="tnum mt-1.5 text-sm text-chalk">{formatDate(data.profile.createdAt)}</p>
          <p className="legend mt-3">Orders</p>
          <p className="tnum mt-1 text-sm text-chalk">{data.orders.length}</p>
        </div>
      </aside>

      <section className="min-w-0">
        {tab === "profile" && (
          <Panel title="My Profile" subtitle="Your account details">
            <dl className="grid gap-px bg-line sm:grid-cols-2">
              {[
                ["Name", data.profile.name],
                ["Email", data.profile.email],
                ["Phone", data.profile.phone ?? "—"],
                ["Role", data.profile.role],
              ].map(([k, v]) => (
                <div key={k} className="bg-panel px-5 py-4">
                  <dt className="legend">{k}</dt>
                  <dd className="mt-1.5 text-sm text-chalk">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-3 border-t border-line px-5 py-4">
              <LinkButton href="/settings" variant="outline" size="sm">
                Edit details
              </LinkButton>
              {/* settings panel lives in the Account Settings section */}
              <LinkButton href="/shop" size="sm">
                Shop new arrivals
              </LinkButton>
            </div>
          </Panel>
        )}

        {tab === "orders" && (
          <Panel title="My Orders" subtitle={`${data.orders.length} orders placed`}>
            {data.orders.length === 0 ? (
              <div className="p-5">
                <Empty
                  title="No orders yet"
                  hint="Once you place an order it appears here with live status."
                  action={<LinkButton href="/shop" size="sm">Start shopping</LinkButton>}
                />
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {data.orders.map((o) => (
                  <li key={o.id} className="px-5 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-4">
                        <div className="flex -space-x-3">
                          {o.items.slice(0, 3).map((i) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              key={i.id}
                              src={i.image || "/images/prod-tee.jpg"}
                              alt=""
                              className="h-10 w-9 border border-line object-cover"
                            />
                          ))}
                        </div>
                        <div>
                          <p className="tnum display text-base text-chalk">{o.orderNumber}</p>
                          <p className="legend mt-1">
                            {formatDate(o.placedAt)} · {o.paymentMethod}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <Tag tone={STATUS_TONE[o.status] ?? "neutral"}>{o.status}</Tag>
                        <span className="tnum text-chalk">{formatINR(o.total)}</span>
                        <Link
                          href={`/orders/${o.id}`}
                          className="legend legend-light hover:text-violet-2"
                        >
                          Open →
                        </Link>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}

        {tab === "tracking" && (
          <Panel title="Order Tracking" subtitle="Live status of every shipment">
            {data.orders.length === 0 ? (
              <div className="p-5">
                <Empty title="Nothing to track" hint="Your orders will appear here the moment they are placed." />
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {data.orders.slice(0, 8).map((o) => (
                  <li key={o.id} className="px-5 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="tnum text-sm text-chalk">{o.orderNumber}</span>
                      <span className="legend">{o.status}</span>
                    </div>
                    <div className="mt-3">
                      <TrackingBar status={o.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}

        {tab === "wishlist" && (
          <Panel title="Wishlist" subtitle={`${data.wishlist.length} saved pieces`}>
            {data.wishlist.length === 0 ? (
              <div className="p-5">
                <Empty title="Wishlist is empty" hint="Tap the heart on any product to save it here." />
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {data.wishlist.map((p) => (
                  <li key={p.id} className="flex items-center gap-4 px-5 py-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.image} alt="" className="h-16 w-14 border border-line object-cover" />
                    <div className="min-w-0 flex-1">
                      <Link href={`/product/${p.slug}`} className="display text-base text-chalk hover:text-violet-2">
                        {p.name}
                      </Link>
                      <p className="tnum mt-1 text-sm text-mute">{formatINR(p.price)}</p>
                    </div>
                    <LinkButton href={`/product/${p.slug}`} size="sm" variant="outline">
                      View
                    </LinkButton>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}

        {tab === "designs" && (
          <Panel title="Saved Designs" subtitle="Custom artwork stored in the studio">
            {data.designs.length === 0 ? (
              <div className="p-5">
                <Empty
                  title="No saved designs"
                  hint="Open the design studio, build a piece and save it — it stays here."
                  action={<LinkButton href="/custom" size="sm">Open design studio</LinkButton>}
                />
              </div>
            ) : (
              <ul className="grid gap-4 p-5 sm:grid-cols-2">
                {data.designs.map((d) => (
                  <li key={d.id} className="plate p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className="h-16 w-14 shrink-0 border border-line"
                        style={{ background: d.baseColor }}
                      />
                      <Tag
                        tone={
                          d.status === "approved"
                            ? "success"
                            : d.status === "rejected"
                              ? "alert"
                              : "violet"
                        }
                      >
                        {d.status}
                      </Tag>
                    </div>
                    <p className="display mt-3 text-base text-chalk">{d.title}</p>
                    <p className="legend mt-1">
                      {d.garment} · {d.side} · {formatINR(d.price)}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <LinkButton href={`/custom?design=${d.id}`} size="sm" variant="outline" className="flex-1">
                        Open
                      </LinkButton>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}

        {tab === "addresses" && (
          <Panel
            title="My Addresses"
            subtitle={`${data.addresses.length} saved`}
            action={
              <button
                onClick={() => setAddrOpen((v) => !v)}
                className="flex items-center gap-2 border border-line px-4 py-2 text-[10px] uppercase tracking-[0.16em] text-chalk hover:border-chalk"
              >
                <Plus size={13} /> Add address
              </button>
            }
          >
            {addrOpen && (
              <form onSubmit={saveAddress} className="grid gap-4 border-b border-line bg-raise p-5 sm:grid-cols-2">
                {(
                  [
                    ["label", "Label"],
                    ["fullName", "Full name"],
                    ["phone", "Phone"],
                    ["line1", "Address line 1"],
                    ["line2", "Address line 2"],
                    ["city", "City"],
                    ["state", "State"],
                    ["postalCode", "PIN code"],
                  ] as const
                ).map(([k, label]) => (
                  <label key={k} className="block">
                    <span className="legend mb-1.5 block">{label}</span>
                    <input
                      required={k !== "line2" && k !== "label"}
                      value={addr[k]}
                      onChange={(e) => setAddr({ ...addr, [k]: e.target.value })}
                      className="field"
                    />
                  </label>
                ))}
                <div className="flex items-end gap-3 sm:col-span-2">
                  <button
                    type="submit"
                    className="border border-chalk bg-chalk px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] text-ink"
                  >
                    Save address
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddrOpen(false)}
                    className="legend legend-light hover:text-chalk"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
            {data.addresses.length === 0 ? (
              <div className="p-5">
                <Empty title="No addresses yet" hint="Add one to speed through checkout." />
              </div>
            ) : (
              <ul className="grid gap-4 p-5 sm:grid-cols-2">
                {data.addresses.map((a) => (
                  <li key={a.id} className="plate p-4">
                    <div className="flex items-center justify-between">
                      <span className="legend">{a.label}</span>
                      {a.isDefault && <Tag tone="violet">Default</Tag>}
                    </div>
                    <p className="mt-2 text-sm text-chalk">{a.fullName}</p>
                    <p className="mt-1 text-sm leading-relaxed text-mute">
                      {a.line1}
                      {a.line2 ? `, ${a.line2}` : ""}
                      <br />
                      {a.city}, {a.state} {a.postalCode}
                      <br />
                      <span className="tnum">{a.phone}</span>
                    </p>
                    <div className="mt-3 flex gap-3">
                      {!a.isDefault && (
                        <button
                          onClick={async () => {
                            await fetch("/api/account/addresses", {
                              method: "PATCH",
                              headers: { "content-type": "application/json" },
                              body: JSON.stringify({ id: a.id, isDefault: true }),
                            });
                            void load();
                          }}
                          className="legend legend-light hover:text-chalk"
                        >
                          Set default
                        </button>
                      )}
                      <button
                        onClick={() => deleteAddress(a.id)}
                        className="flex items-center gap-1.5 legend hover:text-alert"
                      >
                        <Trash2 size={11} /> Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}

        {tab === "payments" && (
          <Panel title="Payment History" subtitle={`${data.payments.length} transactions`}>
            {data.payments.length === 0 ? (
              <div className="p-5">
                <Empty title="No payments yet" hint="Transactions appear here after checkout." />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-sm">
                  <thead>
                    <tr className="border-b border-line">
                      {["Date", "Provider", "Reference", "Amount", "Status"].map((h) => (
                        <th key={h} className="legend px-5 py-3 text-left">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.payments.map((p) => (
                      <tr key={p.id} className="border-b border-line-soft">
                        <td className="tnum px-5 py-3 text-mute">{formatDate(p.createdAt)}</td>
                        <td className="px-5 py-3 capitalize text-chalk">{p.provider}</td>
                        <td className="tnum px-5 py-3 text-xs text-mute">
                          {p.razorpayPaymentId ?? "—"}
                        </td>
                        <td className="tnum px-5 py-3 text-chalk">{formatINR(p.amount)}</td>
                        <td className="px-5 py-3">
                          <Tag tone={p.status === "captured" ? "success" : "neutral"}>
                            {p.status}
                          </Tag>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        )}

        {tab === "returns" && (
          <Panel title="Return Requests" subtitle="7-day return window on all pieces">
            {data.returns.length === 0 ? (
              <div className="p-5">
                <Empty
                  title="No return requests"
                  hint="Open any delivered order and choose 'Request a return'."
                  action={<LinkButton href="/orders" size="sm" variant="outline">Go to orders</LinkButton>}
                />
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {data.returns.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div>
                      <p className="text-sm text-chalk">{r.reason}</p>
                      <p className="legend mt-1">Requested {formatDate(r.createdAt)}</p>
                    </div>
                    <Tag tone={r.status === "approved" ? "success" : "violet"}>{r.status}</Tag>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}

        {tab === "notifications" && (
          <Panel title="Notifications" subtitle={`${unread} unread`}>
            {data.notifications.length === 0 ? (
              <div className="p-5">
                <Empty title="All caught up" hint="Order updates and drop alerts land here." />
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {data.notifications.map((n) => (
                  <li key={n.id} className="flex gap-4 px-5 py-4">
                    <span
                      className={cn(
                        "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                        n.isRead ? "bg-line" : "bg-violet"
                      )}
                    />
                    <div>
                      <p className="text-sm text-chalk">{n.title}</p>
                      <p className="mt-1 text-sm text-mute">{n.body}</p>
                      <p className="legend mt-1.5">{formatDateTime(n.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}

        {tab === "settings" && <SettingsPanel name={data.profile.name} email={data.profile.email} phone={data.profile.phone ?? ""} />}
      </section>
    </div>
  );
}

function Panel({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="plate">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 className="display text-xl text-chalk">{title}</h2>
          {subtitle && <p className="legend mt-1">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

function SettingsPanel({ name, email, phone }: { name: string; email: string; phone: string }) {
  const router = useRouter();
  const { toast, refresh } = useStore();
  const [form, setForm] = useState({ name, phone, password: "" });
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: form.name, phone: form.phone }),
      });
      if (!res.ok) throw new Error();
      if (form.password.length >= 8) {
        await fetch("/api/account/password", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ password: form.password }),
        });
      }
      toast("Settings updated");
      await refresh();
      router.refresh();
    } catch {
      toast("Could not update settings", "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Account Settings" subtitle="Update your details or password">
      <form onSubmit={save} className="grid gap-4 p-5 sm:grid-cols-2">
        <label className="block">
          <span className="legend mb-1.5 block">Full name</span>
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="field"
            required
          />
        </label>
        <label className="block">
          <span className="legend mb-1.5 block">Phone</span>
          <input
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="field"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="legend mb-1.5 block">Email (locked)</span>
          <input value={email} readOnly className="field text-mute" />
        </label>
        <label className="block sm:col-span-2">
          <span className="legend mb-1.5 block">New password (leave blank to keep current)</span>
          <input
            type="password"
            minLength={8}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="field"
            placeholder="Minimum 8 characters"
          />
        </label>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={busy}
            className="border border-chalk bg-chalk px-6 py-3 text-[11px] uppercase tracking-[0.18em] text-ink disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </Panel>
  );
}
