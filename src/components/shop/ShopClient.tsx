"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X, Search } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { Empty, Legend, LinkButton } from "@/components/ui";
import { SIZES, cn, formatINR } from "@/lib/utils";
import type { ProductMeta } from "@/lib/catalog";

type Category = { id: string; slug: string; name: string };

const SORTS = [
  ["featured", "Featured"],
  ["newest", "Newest"],
  ["bestselling", "Best selling"],
  ["price-asc", "Price: low to high"],
  ["price-desc", "Price: high to low"],
  ["rating", "Top rated"],
] as const;

const COLOR_OPTIONS = [
  ["Matte Black", "#0C0C0F"],
  ["Charcoal", "#2A2A31"],
  ["Bone White", "#EDEDE8"],
  ["Ash Grey", "#8A8A93"],
  ["Deep Violet", "#3B2E7A"],
] as const;

export function ShopClient({
  products,
  categories,
}: {
  products: ProductMeta[];
  categories: Category[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(sp.get("q") ?? "");

  const active = useMemo(() => {
    const entries = Array.from(sp.entries());
    return entries.filter(([k]) => !["sort"].includes(k));
  }, [sp]);

  function setParam(key: string, value?: string) {
    const next = new URLSearchParams(sp.toString());
    if (!value) next.delete(key);
    else next.set(key, value);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }

  function toggleSize(size: string) {
    setParam("size", sp.get("size") === size ? undefined : size);
  }

  function toggleColor(color: string) {
    setParam("color", sp.get("color") === color ? undefined : color);
  }

  function clearAll() {
    router.replace(pathname, { scroll: false });
  }

  const filters = (
    <div className="space-y-7">
      <div>
        <Legend className="block border-b border-line pb-2">Search</Legend>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setParam("q", q || undefined);
          }}
          className="mt-3 flex gap-2"
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Hoodie, SKU…"
            aria-label="Search products"
            className="field"
          />
          <button
            type="submit"
            aria-label="Search"
            className="flex w-10 shrink-0 items-center justify-center border border-line text-mute hover:border-chalk hover:text-chalk"
          >
            <Search size={15} />
          </button>
        </form>
      </div>

      <div>
        <Legend className="block border-b border-line pb-2">Category</Legend>
        <ul className="mt-2 space-y-1">
          <li>
            <button
              onClick={() => setParam("category", undefined)}
              className={cn(
                "flex w-full items-center justify-between py-1.5 text-left text-sm transition-colors",
                !sp.get("category") ? "text-chalk" : "text-mute hover:text-chalk"
              )}
            >
              All products
              <span className="tnum legend">—</span>
            </button>
          </li>
          {categories.map((c) => (
            <li key={c.slug}>
              <button
                onClick={() => setParam("category", sp.get("category") === c.slug ? undefined : c.slug)}
                className={cn(
                  "flex w-full items-center justify-between py-1.5 text-left text-sm transition-colors",
                  sp.get("category") === c.slug ? "text-chalk" : "text-mute hover:text-chalk"
                )}
              >
                {c.name}
                <span className="legend">→</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <Legend className="block border-b border-line pb-2">Collection</Legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            ["new", "New"],
            ["best", "Best sellers"],
            ["limited", "Limited"],
          ].map(([v, label]) => (
            <button
              key={v}
              onClick={() => setParam("collection", sp.get("collection") === v ? undefined : v)}
              className={cn(
                "border px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] transition-colors",
                sp.get("collection") === v
                  ? "border-chalk bg-chalk text-ink"
                  : "border-line text-mute hover:border-chalk hover:text-chalk"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Legend className="block border-b border-line pb-2">Size</Legend>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {SIZES.map((s) => (
            <button
              key={s}
              onClick={() => toggleSize(s)}
              className={cn(
                "border py-2 text-[11px] tracking-[0.1em] transition-colors",
                sp.get("size") === s
                  ? "border-chalk bg-chalk text-ink"
                  : "border-line text-mute hover:border-chalk hover:text-chalk"
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Legend className="block border-b border-line pb-2">Colour</Legend>
        <div className="mt-3 space-y-1.5">
          {COLOR_OPTIONS.map(([name, hex]) => (
            <button
              key={name}
              onClick={() => toggleColor(name)}
              className={cn(
                "flex w-full items-center gap-3 py-1 text-left text-xs transition-colors",
                sp.get("color") === name ? "text-chalk" : "text-mute hover:text-chalk"
              )}
            >
              <span
                className="h-4 w-4 shrink-0 rounded-full border border-line"
                style={{ background: hex }}
              />
              {name}
              {sp.get("color") === name && <span className="ml-auto legend text-violet-2">on</span>}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Legend className="block border-b border-line pb-2">Price</Legend>
        <div className="mt-3 flex items-center gap-2">
          <input
            type="number"
            min={0}
            placeholder="Min"
            aria-label="Minimum price"
            value={sp.get("min") ?? ""}
            onChange={(e) => setParam("min", e.target.value || undefined)}
            className="field tnum"
          />
          <span className="text-dim">–</span>
          <input
            type="number"
            min={0}
            placeholder="Max"
            aria-label="Maximum price"
            value={sp.get("max") ?? ""}
            onChange={(e) => setParam("max", e.target.value || undefined)}
            className="field tnum"
          />
        </div>
        <p className="legend mt-2">₹1,299 — ₹3,499 in the current lot</p>
      </div>

      {active.length > 0 && (
        <button
          onClick={clearAll}
          className="w-full border border-alert/50 bg-alert/10 py-2.5 text-[10px] uppercase tracking-[0.2em] text-alert transition-colors hover:bg-alert/20"
        >
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
      {/* desktop rail */}
      <aside className="hidden lg:block">
        <div className="sticky top-24">{filters}</div>
      </aside>

      <div>
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex flex-wrap items-center gap-2">
            {active.map(([k, v]) => (
              <span
                key={k + v}
                className="flex items-center gap-2 border border-line px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-mute"
              >
                {k}: {v}
                <button onClick={() => setParam(k, undefined)} aria-label={`Clear ${k}`}>
                  <X size={11} />
                </button>
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setOpen(true)}
              className="flex items-center gap-2 border border-line px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-mute hover:border-chalk hover:text-chalk lg:hidden"
            >
              <SlidersHorizontal size={13} /> Filters
            </button>
            <select
              aria-label="Sort products"
              value={sp.get("sort") ?? "featured"}
              onChange={(e) => setParam("sort", e.target.value)}
              className="border border-line bg-[#0c0c0f] px-3 py-2 text-[11px] uppercase tracking-[0.14em] text-chalk outline-none focus:border-violet"
            >
              {SORTS.map(([v, label]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {products.length === 0 ? (
          <Empty
            title="Nothing matches that"
            hint="Loosen a filter or search a different term — the current lot has 12 styles."
            action={
              <LinkButton href="/shop" variant="outline" size="sm">
                Reset catalogue
              </LinkButton>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-3">
            {products.map((p, i) => (
              <ProductCard key={p.id} p={p} index={i} />
            ))}
          </div>
        )}

        <div className="mt-10 flex items-center justify-between border-t border-line pt-5">
          <span className="tnum legend">
            Showing {products.length} of {products.length}
          </span>
          <span className="legend">Free shipping over {formatINR(2999)}</span>
        </div>
      </div>

      {/* mobile filter sheet */}
      {open && (
        <div className="fixed inset-0 z-[100] lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[86%] max-w-sm overflow-y-auto border-r border-line bg-[#0a0a0c] p-5">
            <div className="mb-5 flex items-center justify-between">
              <span className="display text-lg text-chalk">Filters</span>
              <button onClick={() => setOpen(false)} aria-label="Close filters">
                <X size={18} className="text-mute" />
              </button>
            </div>
            {filters}
            <button
              onClick={() => setOpen(false)}
              className="mt-6 w-full border border-chalk bg-chalk py-3 text-[11px] uppercase tracking-[0.2em] text-ink"
            >
              Show {products.length} results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
