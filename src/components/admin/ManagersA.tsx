"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Check,
  ChevronDown,
  Download,
  Eye,
  Package,
  Pencil,
  Plus,
  Printer,
  Trash2,
  X,
} from "lucide-react";
import { Legend, Tag } from "@/components/ui";
import { STATUS_TONE } from "@/components/orders/Status";
import { ORDER_STATUSES, type OrderStatus } from "@/db/schema";
import { cn, formatDate, formatINR } from "@/lib/utils";

type ProductRow = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  discountPercent: number;
  collection: string;
  isPublished: boolean;
  isFeatured: boolean;
  stock: number;
  images: string[];
  categoryName: string | null;
  variantCount: number;
};

type OrderRow = {
  id: string;
  orderNumber: string;
  customerName: string;
  email: string;
  status: string;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  placedAt: string;
  trackingNumber: string | null;
  carrier: string;
  address: Record<string, string>;
  items: { id: string; name: string; image: string; quantity: number; size: string; color: string; artworkUrl: string | null; designId: string | null }[];
};

type PrintRow = {
  id: string;
  garment: string;
  quantity: number;
  instructions: string;
  printCharge: number;
  status: string;
  progress: number;
  createdAt: string;
  designId: string | null;
  design: { title: string; layers: unknown; baseColor: string; artworkUrl: string | null; side: string } | null;
  customer: string | null;
};

async function api(method: string, body: unknown, url = "/api/admin") {
  const res = await fetch(url, {
    method,
    headers: { "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

/* ============================== PRODUCTS ============================== */

export function ProductsManager({
  products,
  categories,
}: {
  products: ProductRow[];
  categories: { id: string; name: string; slug: string }[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [form, setForm] = useState({
    name: "",
    price: "",
    compareAtPrice: "",
    collection: "new",
    categoryId: "",
    subtitle: "",
    description: "",
    sku: "",
    stock: "12",
    sizes: "S,M,L,XL,XXL",
    colorName: "Matte Black",
    colorHex: "#0C0C0F",
    images: "",
    isPublished: true,
    isFeatured: false,
  });

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(q.toLowerCase()) ||
      p.sku.toLowerCase().includes(q.toLowerCase())
  );

  function startEdit(p: ProductRow) {
    setEditing(p);
    setCreating(false);
    setForm((f) => ({
      ...f,
      name: p.name,
      price: String(p.price),
      compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : "",
      collection: p.collection,
      sku: p.sku,
      subtitle: "",
      description: "",
      images: p.images.join("\n"),
      isPublished: p.isPublished,
      isFeatured: p.isFeatured,
    }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const payload = {
      name: form.name,
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
      collection: form.collection,
      categoryId: form.categoryId || null,
      subtitle: form.subtitle,
      description: form.description,
      sku: form.sku,
      stock: Number(form.stock),
      sizes: form.sizes.split(",").map((s) => s.trim()).filter(Boolean),
      colors: [{ name: form.colorName, hex: form.colorHex }],
      images: form.images.split("\n").map((s) => s.trim()).filter(Boolean),
      isPublished: form.isPublished,
      isFeatured: form.isFeatured,
      discountPercent: 0,
    };
    const res = await api(editing ? "PATCH" : "POST", {
      entity: "product",
      id: editing?.id,
      data: payload,
    });
    setBusy(false);
    if (!res.ok) return alert(res.data.error ?? "Failed");
    setEditing(null);
    setCreating(false);
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Delete this product permanently?")) return;
    await api("DELETE", null, `/api/admin?entity=product&id=${id}`);
    router.refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <div className="flex items-center gap-4">
          <Legend>Products — {products.length}</Legend>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name or SKU"
            className="field w-52 py-1.5 text-xs"
          />
        </div>
        <button
          onClick={() => {
            setCreating(true);
            setEditing(null);
            setForm((f) => ({ ...f, name: "", price: "", sku: "", images: "", subtitle: "", description: "" }));
          }}
          className="flex items-center gap-2 border border-chalk bg-chalk px-4 py-2 text-[10px] uppercase tracking-[0.16em] text-ink"
        >
          <Plus size={13} /> Add product
        </button>
      </div>

      {(creating || editing) && (
        <form onSubmit={submit} className="grid gap-4 border-b border-line bg-raise p-5 md:grid-cols-3">
          <div className="md:col-span-3 flex items-center justify-between">
            <Legend>{editing ? `Editing — ${editing.name}` : "New product"}</Legend>
            <button type="button" onClick={() => { setCreating(false); setEditing(null); }}>
              <X size={15} className="text-mute" />
            </button>
          </div>
          <label className="block">
            <span className="legend mb-1.5 block">Name *</span>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field" />
          </label>
          <label className="block">
            <span className="legend mb-1.5 block">Price ₹ *</span>
            <input required type="number" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="field tnum" />
          </label>
          <label className="block">
            <span className="legend mb-1.5 block">Compare at ₹</span>
            <input type="number" min={0} value={form.compareAtPrice} onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })} className="field tnum" />
          </label>
          <label className="block">
            <span className="legend mb-1.5 block">Collection</span>
            <select value={form.collection} onChange={(e) => setForm({ ...form, collection: e.target.value })} className="field">
              {["new", "best", "limited", "hoodie", "sweatshirt", "oversized"].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="legend mb-1.5 block">Category</span>
            <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="field">
              <option value="">— none —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="legend mb-1.5 block">SKU</span>
            <input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="auto" className="field tnum" />
          </label>
          <label className="block">
            <span className="legend mb-1.5 block">Subtitle</span>
            <input value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} className="field" />
          </label>
          <label className="block">
            <span className="legend mb-1.5 block">Stock per variant</span>
            <input type="number" min={0} value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="field tnum" />
          </label>
          <label className="block md:col-span-3">
            <span className="legend mb-1.5 block">Description</span>
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="field resize-none" />
          </label>
          <label className="block">
            <span className="legend mb-1.5 block">Sizes (comma separated)</span>
            <input value={form.sizes} onChange={(e) => setForm({ ...form, sizes: e.target.value })} className="field" />
          </label>
          <label className="block">
            <span className="legend mb-1.5 block">Colour name</span>
            <input value={form.colorName} onChange={(e) => setForm({ ...form, colorName: e.target.value })} className="field" />
          </label>
          <label className="block">
            <span className="legend mb-1.5 block">Colour hex</span>
            <input type="color" value={form.colorHex} onChange={(e) => setForm({ ...form, colorHex: e.target.value })} className="field h-[42px] p-1" />
          </label>
          <label className="block md:col-span-3">
            <span className="legend mb-1.5 block">Image URLs (one per line)</span>
            <textarea rows={3} value={form.images} onChange={(e) => setForm({ ...form, images: e.target.value })} placeholder={"/images/prod-tee.jpg"} className="field resize-none" />
          </label>
          <div className="flex flex-wrap items-center gap-5 md:col-span-3">
            <label className="flex items-center gap-2 text-xs text-mute">
              <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} />
              Published
            </label>
            <label className="flex items-center gap-2 text-xs text-mute">
              <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} />
              Featured
            </label>
            <button
              type="submit"
              disabled={busy}
              className="ml-auto border border-chalk bg-chalk px-6 py-2.5 text-[11px] uppercase tracking-[0.16em] text-ink disabled:opacity-50"
            >
              {busy ? "Saving…" : editing ? "Save changes" : "Create product"}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead>
            <tr className="border-b border-line">
              {["Product", "SKU", "Price", "Stock", "Collection", "Status", ""].map((h) => (
                <th key={h} className="legend px-5 py-3 text-left">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr key={p.id} className="border-b border-line-soft hover:bg-raise/60">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.images[0] ?? "/images/prod-tee.jpg"} alt="" className="h-10 w-9 border border-line object-cover" />
                    <div>
                      <p className="text-chalk">{p.name}</p>
                      <p className="legend">{p.categoryName ?? "uncategorised"}</p>
                    </div>
                  </div>
                </td>
                <td className="tnum px-5 py-3 text-mute">{p.sku}</td>
                <td className="tnum px-5 py-3 text-chalk">{formatINR(p.price)}</td>
                <td className="tnum px-5 py-3">
                  <span className={p.stock <= 12 ? "text-alert" : "text-mute"}>{p.stock}</span>
                  <span className="legend"> / {p.variantCount} variants</span>
                </td>
                <td className="px-5 py-3 text-mute">{p.collection}</td>
                <td className="px-5 py-3">
                  <button
                    onClick={async () => {
                      await api("PATCH", { entity: "product", id: p.id, data: { isPublished: !p.isPublished } });
                      router.refresh();
                    }}
                  >
                    <Tag tone={p.isPublished ? "success" : "alert"}>
                      {p.isPublished ? "live" : "draft"}
                    </Tag>
                  </button>
                </td>
                <td className="px-5 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => startEdit(p)}
                      aria-label="Edit"
                      className="border border-line p-1.5 text-mute hover:border-chalk hover:text-chalk"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={() => remove(p.id)}
                      aria-label="Delete"
                      className="border border-line p-1.5 text-mute hover:border-alert hover:text-alert"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* =============================== ORDERS =============================== */

export function OrdersManager({ orders }: { orders: OrderRow[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState("All");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const filtered = orders.filter(
    (o) =>
      (filter === "All" || o.status === filter) &&
      (q === "" ||
        o.orderNumber.toLowerCase().includes(q.toLowerCase()) ||
        o.customerName.toLowerCase().includes(q.toLowerCase()) ||
        o.email.toLowerCase().includes(q.toLowerCase()))
  );

  async function setStatus(id: string, status: string) {
    setBusy(true);
    await api("PATCH", { entity: "order", id, status });
    setBusy(false);
    router.refresh();
  }

  async function saveTracking(id: string, trackingNumber: string, carrier: string) {
    setBusy(true);
    await api("PATCH", { entity: "order", id, trackingNumber, carrier });
    setBusy(false);
    router.refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <Legend>Orders — {orders.length}</Legend>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search order, name, email"
            className="field w-56 py-1.5 text-xs"
          />
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {["All", ...ORDER_STATUSES, "Cancelled"].map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={cn(
                  "shrink-0 border px-2.5 py-1.5 text-[9px] uppercase tracking-[0.14em]",
                  filter === s ? "border-chalk bg-chalk text-ink" : "border-line text-mute hover:text-chalk"
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <a
          href="/api/admin/export?report=orders"
          className="flex items-center gap-2 legend legend-light border border-line px-3 py-1.5 hover:border-chalk hover:text-chalk"
        >
          <Download size={12} /> Export CSV
        </a>
      </div>

      <ul className="divide-y divide-line">
        {filtered.map((o) => (
          <li key={o.id}>
            <div className="flex flex-wrap items-center gap-4 px-5 py-4">
              <div className="min-w-[190px]">
                <p className="tnum display text-base text-chalk">{o.orderNumber}</p>
                <p className="legend mt-1">{formatDate(o.placedAt)}</p>
              </div>
              <div className="min-w-[190px] flex-1">
                <p className="text-sm text-chalk">{o.customerName}</p>
                <p className="legend mt-1">{o.email}</p>
              </div>
              <div className="flex items-center gap-3">
                <Tag tone={STATUS_TONE[o.status] ?? "neutral"}>{o.status}</Tag>
                <span className="tnum text-chalk">{formatINR(o.total)}</span>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={o.status}
                  disabled={busy}
                  onChange={(e) => setStatus(o.id, e.target.value)}
                  aria-label="Order status"
                  className="border border-line bg-[#0c0c0f] px-2 py-1.5 text-[10px] uppercase tracking-[0.12em] text-chalk outline-none focus:border-violet"
                >
                  {[...ORDER_STATUSES, "Cancelled", "Returned"].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <button
                  onClick={() => setOpen(open === o.id ? null : o.id)}
                  className="flex items-center gap-1.5 border border-line px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] text-mute hover:text-chalk"
                >
                  <Eye size={12} /> {open === o.id ? "Hide" : "Details"}
                  <ChevronDown size={12} className={cn("transition-transform", open === o.id && "rotate-180")} />
                </button>
              </div>
            </div>

            {open === o.id && (
              <div className="grid gap-5 border-t border-line bg-raise px-5 py-5 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <Legend className="block border-b border-line pb-2">Items &amp; artwork</Legend>
                  <ul className="mt-3 space-y-3">
                    {o.items.map((i) => (
                      <li key={i.id} className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={i.image || "/images/prod-tee.jpg"} alt="" className="h-12 w-10 border border-line object-cover" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-chalk">{i.name}</p>
                          <p className="legend mt-0.5">{[i.size, i.color, `×${i.quantity}`].filter(Boolean).join(" · ")}</p>
                          {i.artworkUrl && (
                            <a href={i.artworkUrl} target="_blank" rel="noreferrer" className="legend mt-1 inline-block text-violet-2 hover:underline">
                              View customer artwork ↗
                            </a>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <a
                      href={`https://wa.me/${(o.address.phone ?? "").replace(/\D/g, "")}?text=Hi%20${encodeURIComponent(o.customerName)},%20your%20VINZOLA%20order%20${o.orderNumber}%20update:`}
                      target="_blank"
                      rel="noreferrer"
                      className="border border-line px-3 py-2 text-[10px] uppercase tracking-[0.14em] text-chalk hover:border-chalk"
                    >
                      WhatsApp customer
                    </a>
                    <a
                      href={`mailto:${o.email}?subject=VINZOLA%20CREATION%20${o.orderNumber}`}
                      className="border border-line px-3 py-2 text-[10px] uppercase tracking-[0.14em] text-chalk hover:border-chalk"
                    >
                      Email customer
                    </a>
                  </div>
                </div>

                <div>
                  <Legend className="block border-b border-line pb-2">Shipping &amp; tracking</Legend>
                  <address className="mt-3 not-italic text-sm leading-relaxed text-mute">
                    {o.address.fullName}
                    <br />
                    {o.address.line1}
                    {o.address.line2 ? <>, {o.address.line2}</> : null}
                    <br />
                    {o.address.city}, {o.address.state} {o.address.postalCode}
                    <br />
                    <span className="tnum">{o.address.phone}</span>
                  </address>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      saveTracking(o.id, String(f.get("tracking") ?? ""), String(f.get("carrier") ?? ""));
                    }}
                    className="mt-3 space-y-2"
                  >
                    <input name="carrier" defaultValue={o.carrier} placeholder="Carrier (Bluedart)" className="field" />
                    <input name="tracking" defaultValue={o.trackingNumber ?? ""} placeholder="Tracking number" className="field tnum" />
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full border border-chalk bg-chalk py-2.5 text-[10px] uppercase tracking-[0.16em] text-ink disabled:opacity-50"
                    >
                      <Printer size={12} className="mr-1.5 inline" /> Save tracking info
                    </button>
                  </form>
                  <p className="legend mt-3">Payment: {o.paymentMethod} · {o.paymentStatus}</p>
                </div>
              </div>
            )}
          </li>
        ))}
        {filtered.length === 0 && (
          <li className="px-5 py-10 text-center text-sm text-mute">No orders match that filter.</li>
        )}
      </ul>
    </div>
  );
}

/* =========================== CUSTOM PRINTS =========================== */

export function PrintsManager({ prints }: { prints: PrintRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function update(id: string, data: Record<string, unknown>) {
    setBusy(true);
    await api("PATCH", { entity: "print", id, ...data });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
      {prints.map((p) => {
        const layers = Array.isArray(p.design?.layers) ? (p.design!.layers as Record<string, unknown>[]) : [];
        return (
          <article key={p.id} className="border border-line bg-panel">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div>
                <Legend>{p.garment}</Legend>
                <p className="mt-1 text-sm text-chalk">{p.design?.title ?? "Custom artwork"}</p>
              </div>
              <Tag tone={p.status === "approved" ? "success" : p.status === "rejected" ? "alert" : "violet"}>
                {p.status}
              </Tag>
            </div>

            <div
              className="relative m-4 flex h-40 items-center justify-center border border-line"
              style={{ background: p.design?.baseColor ?? "#101013" }}
            >
              {p.design?.artworkUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.design.artworkUrl} alt="Customer artwork" className="max-h-32 max-w-[80%] object-contain" />
              ) : layers.length ? (
                <div className="px-3 text-center">
                  {layers.slice(0, 3).map((l, i) => (
                    <p
                      key={i}
                      className="uppercase leading-tight"
                      style={{
                        color: String(l.color ?? "#fff"),
                        fontSize: `${Math.min(26, Number(l.size ?? 24) * 0.7)}px`,
                        fontFamily: String(l.font ?? "sans-serif"),
                      }}
                    >
                      {String(l.value ?? "")}
                    </p>
                  ))}
                </div>
              ) : (
                <span className="legend">No preview</span>
              )}
              <span className="legend absolute bottom-2 right-2 bg-black/60 px-2 py-1">
                {p.design?.side ?? "front"}
              </span>
            </div>

            <div className="px-4 pb-4">
              <p className="legend">Qty {p.quantity} · Charge {formatINR(p.printCharge)}</p>
              <p className="mt-2 text-xs leading-relaxed text-mute">
                {p.instructions || "No printing instructions supplied."}
              </p>
              <p className="legend mt-2">Artwork: {layers.length} layer(s)</p>

              <div className="mt-3">
                <div className="flex items-center justify-between">
                  <Legend>Progress</Legend>
                  <span className="tnum legend">{p.progress}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  defaultValue={p.progress}
                  disabled={busy}
                  onChange={(e) => update(p.id, { progress: e.target.value })}
                  className="mt-2 w-full"
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() => update(p.id, { status: "approved", progress: Math.max(p.progress, 30), designId: p.designId })}
                  disabled={busy}
                  className="flex items-center gap-1.5 border border-[#3ddc97]/50 bg-[#3ddc97]/10 px-3 py-2 text-[10px] uppercase tracking-[0.14em] text-[#3ddc97] hover:bg-[#3ddc97]/20"
                >
                  <Check size={12} /> Approve
                </button>
                <button
                  onClick={() => update(p.id, { status: "rejected", designId: p.designId })}
                  disabled={busy}
                  className="flex items-center gap-1.5 border border-alert/50 bg-alert/10 px-3 py-2 text-[10px] uppercase tracking-[0.14em] text-alert hover:bg-alert/20"
                >
                  <X size={12} /> Reject
                </button>
                <button
                  onClick={() => update(p.id, { status: "printing", progress: 60 })}
                  disabled={busy}
                  className="border border-line px-3 py-2 text-[10px] uppercase tracking-[0.14em] text-mute hover:text-chalk"
                >
                  Printing
                </button>
                <button
                  onClick={() => update(p.id, { status: "ready", progress: 100 })}
                  disabled={busy}
                  className="border border-line px-3 py-2 text-[10px] uppercase tracking-[0.14em] text-mute hover:text-chalk"
                >
                  Ready
                </button>
                {p.design?.artworkUrl && (
                  <a
                    href={p.design.artworkUrl}
                    download
                    className="flex items-center gap-1.5 border border-line px-3 py-2 text-[10px] uppercase tracking-[0.14em] text-mute hover:text-chalk"
                  >
                    <Download size={12} /> Download
                  </a>
                )}
              </div>
            </div>
          </article>
        );
      })}
      {prints.length === 0 && (
        <p className="col-span-full border border-line bg-panel px-5 py-12 text-center text-sm text-mute">
          The printing queue is empty — customer submissions appear here instantly.
        </p>
      )}
    </div>
  );
}

export function AdminShellHead({
  legend,
  title,
  action,
}: {
  legend: string;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
      <div>
        <Legend className="text-violet-2">{legend}</Legend>
        <h1 className="display mt-2 text-[clamp(1.7rem,4vw,3rem)] text-chalk">{title}</h1>
      </div>
      {action}
    </header>
  );
}
