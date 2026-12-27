"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Minus, Plus, Ticket, UserX, UserCheck, Search } from "lucide-react";
import { Legend, Tag } from "@/components/ui";
import { cn, formatDate, formatINR } from "@/lib/utils";

async function api(method: string, body: unknown) {
  const res = await fetch("/api/admin", {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

/* ============================== INVENTORY ============================= */

type VariantRow = {
  id: string;
  sku: string;
  size: string;
  color: string;
  colorHex: string;
  stock: number;
  productName: string;
};

export function InventoryManager({ variants }: { variants: VariantRow[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);
  const [busy, setBusy] = useState(false);

  const filtered = variants.filter(
    (v) =>
      (!onlyLow || v.stock <= 8) &&
      (q === "" ||
        v.sku.toLowerCase().includes(q.toLowerCase()) ||
        v.productName.toLowerCase().includes(q.toLowerCase()))
  );

  async function adjust(id: string, delta: number) {
    setBusy(true);
    await api("PATCH", { entity: "inventory", id, delta, reason: delta > 0 ? "restock" : "manual sale" });
    setBusy(false);
    router.refresh();
  }

  const totalUnits = variants.reduce((s, v) => s + v.stock, 0);
  const lowCount = variants.filter((v) => v.stock <= 8).length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <div className="flex items-center gap-3">
          <Legend>
            {variants.length} variants · {totalUnits} units · <span className="text-alert">{lowCount} low</span>
          </Legend>
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-dim" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search SKU or product"
              className="field w-56 py-1.5 pl-8 text-xs"
            />
          </div>
        </div>
        <button
          onClick={() => setOnlyLow((v) => !v)}
          className={cn(
            "border px-3 py-2 text-[10px] uppercase tracking-[0.14em]",
            onlyLow ? "border-alert bg-alert/10 text-alert" : "border-line text-mute hover:text-chalk"
          )}
        >
          Low stock only
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] text-sm">
          <thead>
            <tr className="border-b border-line">
              {["SKU", "Product", "Size", "Colour", "Stock", "Adjust"].map((h) => (
                <th key={h} className="legend px-5 py-3 text-left">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((v) => (
              <tr key={v.id} className="border-b border-line-soft hover:bg-raise/60">
                <td className="tnum px-5 py-3 text-mute">{v.sku}</td>
                <td className="px-5 py-3 text-chalk">{v.productName}</td>
                <td className="px-5 py-3 text-mute">{v.size}</td>
                <td className="px-5 py-3">
                  <span className="flex items-center gap-2 text-mute">
                    <span className="h-3 w-3 border border-line" style={{ background: v.colorHex }} />
                    {v.color}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <span
                    className={cn(
                      "tnum",
                      v.stock === 0 ? "text-alert" : v.stock <= 8 ? "text-[#ffb020]" : "text-chalk"
                    )}
                  >
                    {v.stock}
                  </span>
                  {v.stock === 0 && <span className="legend ml-2">sold out</span>}
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => adjust(v.id, -1)}
                      disabled={busy || v.stock === 0}
                      aria-label="Decrease stock"
                      className="border border-line p-1.5 text-mute hover:border-alert hover:text-alert disabled:opacity-30"
                    >
                      <Minus size={12} />
                    </button>
                    <button
                      onClick={() => adjust(v.id, 10)}
                      disabled={busy}
                      aria-label="Add ten to stock"
                      className="border border-line p-1.5 text-mute hover:border-chalk hover:text-chalk"
                    >
                      <Plus size={12} />
                    </button>
                    <span className="legend ml-1">+10 restock</span>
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

/* =============================== COUPONS ============================== */

type CouponRow = {
  id: string;
  code: string;
  description: string;
  type: string;
  value: number;
  minOrder: number;
  maxUses: number;
  usedCount: number;
  isActive: boolean;
};

export function CouponsManager({ coupons }: { coupons: CouponRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    code: "",
    description: "",
    type: "percent",
    value: "10",
    minOrder: "999",
    maxUses: "100",
    isActive: true,
  });

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await api("POST", { entity: "coupon", data: form });
    setBusy(false);
    if (!res.ok) alert(res.data.error ?? "Could not create coupon");
    setForm({ ...form, code: "", description: "" });
    router.refresh();
  }

  async function toggle(c: CouponRow) {
    await api("PATCH", { entity: "coupon", id: c.id, code: c.code, data: { isActive: !c.isActive } });
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Delete this coupon?")) return;
    const res = await fetch(`/api/admin?entity=coupon&id=${id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="border border-line bg-panel">
        <div className="border-b border-line px-5 py-3.5">
          <Legend>Active promotions — {coupons.length}</Legend>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-sm">
            <thead>
              <tr className="border-b border-line">
                {["Code", "Type", "Value", "Min order", "Usage", "Status", ""].map((h) => (
                  <th key={h} className="legend px-5 py-3 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.id} className="border-b border-line-soft">
                  <td className="px-5 py-3">
                    <p className="tnum display text-base text-chalk">{c.code}</p>
                    <p className="legend mt-1 max-w-[220px] truncate">{c.description}</p>
                  </td>
                  <td className="px-5 py-3 text-mute">{c.type}</td>
                  <td className="tnum px-5 py-3 text-chalk">
                    {c.type === "percent" ? `${c.value}%` : formatINR(c.value)}
                  </td>
                  <td className="tnum px-5 py-3 text-mute">{formatINR(c.minOrder)}</td>
                  <td className="tnum px-5 py-3 text-mute">
                    {c.usedCount}/{c.maxUses || "∞"}
                  </td>
                  <td className="px-5 py-3">
                    <button onClick={() => toggle(c)}>
                      <Tag tone={c.isActive ? "success" : "alert"}>
                        {c.isActive ? "active" : "paused"}
                      </Tag>
                    </button>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => remove(c.id)}
                      className="legend legend-light hover:text-alert"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <form onSubmit={create} className="h-fit border border-line bg-panel p-5">
        <Legend className="block border-b border-line pb-3">Create coupon</Legend>
        <div className="mt-4 space-y-3.5">
          <label className="block">
            <span className="legend mb-1.5 block">Code *</span>
            <input
              required
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              placeholder="DROP25"
              className="field tnum uppercase"
            />
          </label>
          <label className="block">
            <span className="legend mb-1.5 block">Description</span>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="25% off the SS26 drop"
              className="field"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="legend mb-1.5 block">Type</span>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="field"
              >
                <option value="percent">Percent</option>
                <option value="flat">Flat ₹</option>
              </select>
            </label>
            <label className="block">
              <span className="legend mb-1.5 block">Value *</span>
              <input
                required
                type="number"
                min={1}
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                className="field tnum"
              />
            </label>
            <label className="block">
              <span className="legend mb-1.5 block">Min order</span>
              <input
                type="number"
                min={0}
                value={form.minOrder}
                onChange={(e) => setForm({ ...form, minOrder: e.target.value })}
                className="field tnum"
              />
            </label>
            <label className="block">
              <span className="legend mb-1.5 block">Max uses</span>
              <input
                type="number"
                min={0}
                value={form.maxUses}
                onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
                className="field tnum"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full border border-chalk bg-chalk py-3 text-[11px] uppercase tracking-[0.16em] text-ink disabled:opacity-50"
          >
            <Ticket size={13} className="mr-1.5 inline" />
            {busy ? "Creating…" : "Create coupon"}
          </button>
          <p className="legend leading-relaxed">
            Customers apply codes at checkout. Validation runs server-side against min order,
            expiry and redemption limits.
          </p>
        </div>
      </form>
    </div>
  );
}

/* ============================== CUSTOMERS ============================= */

type CustomerRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  orderCount: number;
  spend: number;
};

export function CustomersManager({ customers }: { customers: CustomerRow[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(q.toLowerCase()) ||
      c.email.toLowerCase().includes(q.toLowerCase())
  );

  async function toggle(c: CustomerRow) {
    setBusy(true);
    await api("PATCH", { entity: "customer", id: c.id, data: { isActive: !c.isActive } });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="border border-line bg-panel">
      <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
        <Legend>Customers — {customers.length}</Legend>
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-dim" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name or email"
            className="field w-64 py-1.5 pl-8 text-xs"
          />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] text-sm">
          <thead>
            <tr className="border-b border-line">
              {["Customer", "Phone", "Joined", "Orders", "Lifetime spend", "Status", ""].map((h) => (
                <th key={h} className="legend px-5 py-3 text-left">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id} className="border-b border-line-soft hover:bg-raise/60">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center border border-line text-[11px] text-chalk">
                      {c.name.slice(0, 1).toUpperCase()}
                    </span>
                    <div>
                      <p className="text-chalk">{c.name}</p>
                      <p className="legend mt-0.5">{c.email}</p>
                    </div>
                  </div>
                </td>
                <td className="tnum px-5 py-3 text-mute">{c.phone ?? "—"}</td>
                <td className="px-5 py-3 text-mute">{formatDate(c.createdAt)}</td>
                <td className="tnum px-5 py-3 text-chalk">{c.orderCount}</td>
                <td className="tnum px-5 py-3 text-chalk">{formatINR(c.spend)}</td>
                <td className="px-5 py-3">
                  <Tag tone={c.isActive ? "success" : "alert"}>
                    {c.isActive ? "active" : "blocked"}
                  </Tag>
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    onClick={() => toggle(c)}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 border border-line px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] text-mute hover:border-chalk hover:text-chalk"
                  >
                    {c.isActive ? <UserX size={12} /> : <UserCheck size={12} />}
                    {c.isActive ? "Block" : "Unblock"}
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-sm text-mute">
                  No customers match that search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
