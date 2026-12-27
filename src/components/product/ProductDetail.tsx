"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  Minus,
  Plus,
  Ruler,
  ShoppingBag,
  Star,
  Truck,
  RotateCcw,
  ShieldCheck,
  X,
  Box,
} from "lucide-react";
import { useStore } from "@/components/providers";
import { Legend, LinkButton, SectionHead, Tag } from "@/components/ui";
import { ProductCard } from "@/components/ProductCard";
import { cn, formatINR } from "@/lib/utils";
import type { ProductMeta } from "@/lib/catalog";

type Variant = { id: string; size: string; color: string; colorHex: string; stock: number; sku: string };
type Review = { id: string; author: string; rating: number; title: string; body: string; createdAt: string };

const SIZE_CHART = [
  ["XS", "38", "26", "66"],
  ["S", "40", "27", "68"],
  ["M", "42", "28", "70"],
  ["L", "44", "29", "72"],
  ["XL", "46", "30", "74"],
  ["XXL", "48", "31", "76"],
];

export function ProductDetail({
  product,
  variants,
  reviews,
  average,
  related,
}: {
  product: ProductMeta;
  variants: Variant[];
  reviews: Review[];
  average: number;
  related: ProductMeta[];
}) {
  const router = useRouter();
  const { add, wishlist, toggleWishlist, toast } = useStore();
  const [imgIdx, setImgIdx] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [color, setColor] = useState(product.colors[0]?.name ?? "");
  const [size, setSize] = useState("");
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<"description" | "fabric" | "shipping">("description");
  const [chart, setChart] = useState(false);
  const [mode, setMode] = useState<"photo" | "3d">("photo");
  const [reviewOpen, setReviewOpen] = useState(false);
  const galleryRef = useRef<HTMLDivElement>(null);

  const saved = wishlist.includes(product.id);
  const colors = product.colors;
  const sizeStock = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of variants) {
      if (v.color === color) map.set(v.size, (map.get(v.size) ?? 0) + v.stock);
    }
    return map;
  }, [variants, color]);
  const selectedVariant = variants.find((v) => v.size === size && v.color === color);
  const totalStock = variants.reduce((s, v) => s + v.stock, 0);

  function requireSize() {
    if (!size) {
      toast("Select a size first", "err");
      return false;
    }
    return true;
  }

  function handleAdd(buyNow = false) {
    if (!requireSize()) return;
    add({
      productId: product.id,
      variantId: selectedVariant?.id,
      name: product.name,
      size,
      color,
      unitPrice: product.price,
      quantity: qty,
      image: product.image,
    }).then(() => {
      if (buyNow) router.push("/checkout");
    });
  }

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-8 md:px-8 md:py-12">
      {/* breadcrumb */}
      <nav className="mb-6 flex flex-wrap items-center gap-2 legend">
        <Link href="/" className="hover:text-chalk">
          Home
        </Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-chalk">
          Shop
        </Link>
        <span>/</span>
        <Link href={`/shop?category=${product.categorySlug ?? ""}`} className="hover:text-chalk">
          {product.categoryName ?? "Product"}
        </Link>
        <span>/</span>
        <span className="text-chalk">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
        {/* ---------------- gallery ---------------- */}
        <div className="flex gap-3 md:gap-4">
          <div className="hidden w-20 shrink-0 flex-col gap-3 md:flex">
            {product.images.map((src, i) => (
              <button
                key={src + i}
                onClick={() => setImgIdx(i)}
                aria-label={`View image ${i + 1}`}
                className={cn(
                  "relative aspect-[4/5] overflow-hidden border transition-colors",
                  i === imgIdx ? "border-chalk" : "border-line hover:border-mute"
                )}
              >
                <Image src={src} alt="" fill sizes="80px" className="object-cover" />
              </button>
            ))}
            <button
              onClick={() => setMode((m) => (m === "photo" ? "3d" : "photo"))}
              className="flex aspect-[4/5] flex-col items-center justify-center gap-1 border border-line text-mute transition-colors hover:border-violet hover:text-violet-2"
            >
              <Box size={16} />
              <span className="text-[8px] uppercase tracking-[0.16em]">3D</span>
            </button>
          </div>

          <div className="min-w-0 flex-1">
            <div
              ref={galleryRef}
              onMouseMove={(e) => {
                if (mode === "3d") return;
                const r = galleryRef.current?.getBoundingClientRect();
                if (!r) return;
                setZoom({
                  x: ((e.clientX - r.left) / r.width) * 100,
                  y: ((e.clientY - r.top) / r.height) * 100,
                });
              }}
              onMouseLeave={() => setZoom(null)}
              className="relative aspect-[4/5] w-full overflow-hidden border border-line bg-[#0c0c0f] md:aspect-[5/6]"
            >
              {mode === "3d" ? (
                <LazyViewer
                  kind={product.categorySlug === "hoodies" ? "hoodie" : "tee"}
                  color={colorHexOf(colors, color)}
                  print={[product.name.split(" ")[0].toUpperCase()]}
                />
              ) : (
                <>
                  <Image
                    src={product.images[imgIdx] ?? product.image}
                    alt={product.name}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 55vw"
                    className="object-cover transition-transform duration-200"
                    style={
                      zoom
                        ? {
                            transformOrigin: `${zoom.x}% ${zoom.y}%`,
                            transform: "scale(2.1)",
                          }
                        : undefined
                    }
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between p-4">
                    <span className="legend bg-black/60 px-2 py-1 backdrop-blur">
                      {String(imgIdx + 1).padStart(2, "0")} / {String(product.images.length).padStart(2, "0")}
                    </span>
                    <span className="legend hidden bg-black/60 px-2 py-1 backdrop-blur md:block">
                      Hover to zoom
                    </span>
                  </div>
                </>
              )}
              {product.discountPercent > 0 && (
                <span className="absolute left-4 top-4 border border-alert/60 bg-black/70 px-2.5 py-1 text-[10px] font-bold tracking-[0.16em] text-alert">
                  −{product.discountPercent}%
                </span>
              )}
            </div>

            {/* mobile thumbs */}
            <div className="mt-3 flex gap-2 overflow-x-auto md:hidden">
              {product.images.map((src, i) => (
                <button
                  key={src + i}
                  onClick={() => setImgIdx(i)}
                  className={cn(
                    "relative h-16 w-14 shrink-0 overflow-hidden border",
                    i === imgIdx ? "border-chalk" : "border-line"
                  )}
                >
                  <Image src={src} alt="" fill sizes="56px" className="object-cover" />
                </button>
              ))}
              <button
                onClick={() => setMode((m) => (m === "photo" ? "3d" : "photo"))}
                className="flex h-16 w-14 shrink-0 flex-col items-center justify-center gap-1 border border-line text-mute"
              >
                <Box size={15} />
                <span className="text-[8px] tracking-[0.14em]">3D</span>
              </button>
            </div>
          </div>
        </div>

        {/* ---------------- info ---------------- */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="flex items-center justify-between">
            <Legend>{product.categoryName ?? product.sku}</Legend>
            <span className="tnum legend">{product.sku}</span>
          </div>

          <h1 className="display mt-3 text-[clamp(2rem,5vw,3.6rem)] text-chalk">{product.name}</h1>
          <p className="mt-2 text-sm text-mute">{product.subtitle}</p>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <span className="flex gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  size={13}
                  className={i < Math.round(average) ? "fill-violet-2 text-violet-2" : "text-line"}
                />
              ))}
            </span>
            <span className="legend tnum">
              {average.toFixed(1)} · {reviews.length} reviews
            </span>
            <span className="legend tnum">{product.soldCount} sold</span>
          </div>

          <div className="mt-6 flex flex-wrap items-baseline gap-4 border-y border-line py-5">
            <span className="tnum display text-4xl text-chalk">{formatINR(product.price)}</span>
            {product.compareAtPrice && (
              <span className="tnum text-lg text-dim line-through">
                {formatINR(product.compareAtPrice)}
              </span>
            )}
            {product.compareAtPrice && (
              <Tag tone="alert">Save {formatINR(product.compareAtPrice - product.price)}</Tag>
            )}
            <span className="legend ml-auto">
              Incl. of all taxes · Ships in 48 hrs
            </span>
          </div>

          {/* colour */}
          <div className="mt-6">
            <div className="flex items-center justify-between">
              <Legend>
                Colour — <span className="text-chalk">{color || "select"}</span>
              </Legend>
              <span className="legend tnum">{colors.length} options</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {colors.map((c) => (
                <button
                  key={c.name}
                  onClick={() => {
                    setColor(c.name);
                    setSize("");
                  }}
                  title={c.name}
                  aria-label={c.name}
                  className={cn(
                    "h-9 w-9 border-2 transition-all",
                    color === c.name ? "border-chalk" : "border-line hover:border-mute"
                  )}
                  style={{ background: c.hex }}
                />
              ))}
            </div>
          </div>

          {/* size */}
          <div className="mt-6">
            <div className="flex items-center justify-between">
              <Legend>Size — {size || "select"}</Legend>
              <button
                onClick={() => setChart(true)}
                className="flex items-center gap-1.5 legend legend-light hover:text-violet-2"
              >
                <Ruler size={12} /> Size chart
              </button>
            </div>
            <div className="mt-3 grid grid-cols-6 gap-2">
              {product.sizes.map((s) => {
                const stock = sizeStock.get(s) ?? 0;
                return (
                  <button
                    key={s}
                    onClick={() => setSize(s)}
                    disabled={stock === 0}
                    className={cn(
                      "relative border py-2.5 text-[11px] tracking-[0.1em] transition-colors",
                      size === s
                        ? "border-chalk bg-chalk text-ink"
                        : stock === 0
                          ? "border-line-soft text-dim line-through"
                          : "border-line text-mute hover:border-chalk hover:text-chalk"
                    )}
                  >
                    {s}
                    {stock > 0 && stock < 5 && (
                      <span className="absolute -top-1.5 right-1 h-1.5 w-1.5 rounded-full bg-alert" />
                    )}
                  </button>
                );
              })}
            </div>
            <p className="legend mt-2.5">
              {size
                ? (sizeStock.get(size) ?? 0) > 0
                  ? `${sizeStock.get(size)} units available in ${color}`
                  : `Out of stock in ${color} — try another colour`
                : totalStock > 0
                  ? `${totalStock} units in stock across sizes`
                  : "Sold out"}
            </p>
          </div>

          {/* qty + actions */}
          <div className="mt-7 flex flex-wrap items-stretch gap-3">
            <div className="flex items-center border border-line">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="px-3 py-3 text-mute hover:text-chalk"
              >
                <Minus size={14} />
              </button>
              <span className="tnum w-8 text-center text-sm text-chalk">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(10, q + 1))}
                aria-label="Increase quantity"
                className="px-3 py-3 text-mute hover:text-chalk"
              >
                <Plus size={14} />
              </button>
            </div>
            <button
              onClick={() => handleAdd(false)}
              disabled={totalStock === 0}
              className="flex flex-1 items-center justify-center gap-2 border border-chalk bg-chalk px-6 py-3.5 text-[12px] font-medium uppercase tracking-[0.18em] text-ink transition-all hover:bg-white disabled:opacity-40"
            >
              <ShoppingBag size={15} /> Add to cart
            </button>
            <button
              onClick={() => handleAdd(true)}
              disabled={totalStock === 0}
              className="flex items-center justify-center gap-2 border border-violet bg-violet px-6 py-3.5 text-[12px] font-medium uppercase tracking-[0.18em] text-white transition-all hover:bg-[#6a4aff] disabled:opacity-40"
            >
              Buy now
            </button>
            <button
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className={cn(
                "flex w-12 items-center justify-center border transition-colors",
                saved ? "border-violet bg-violet/15 text-violet-2" : "border-line text-mute hover:text-chalk"
              )}
            >
              <Heart size={16} fill={saved ? "currentColor" : "none"} />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-px border border-line bg-line">
            {[
              [Truck, "Free over ₹2,999"],
              [RotateCcw, "7-day returns"],
              [ShieldCheck, "Secure checkout"],
            ].map(([Icon, label], i) => {
              const I = Icon as typeof Truck;
              return (
                <div key={i} className="flex flex-col items-center gap-1.5 bg-panel px-2 py-3 text-center">
                  <I size={14} className="text-violet-2" />
                  <span className="text-[9px] uppercase tracking-[0.14em] text-mute">
                    {label as string}
                  </span>
                </div>
              );
            })}
          </div>

          {/* tabs */}
          <div className="mt-8 border border-line">
            <div className="flex border-b border-line">
              {(
                [
                  ["description", "Description"],
                  ["fabric", "Fabric & Care"],
                  ["shipping", "Shipping"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setTab(k)}
                  className={cn(
                    "flex-1 px-3 py-3 text-[10px] uppercase tracking-[0.16em] transition-colors",
                    tab === k
                      ? "bg-raise text-chalk"
                      : "text-mute hover:text-chalk"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="p-4 text-sm leading-relaxed text-mute">
              {tab === "description" && <p>{product.description}</p>}
              {tab === "fabric" && (
                <ul className="space-y-2">
                  <li>
                    <span className="legend mr-2">Fabric</span>
                    {product.fabric}
                  </li>
                  <li>
                    <span className="legend mr-2">Fit</span>
                    {product.fit}
                  </li>
                  <li>
                    <span className="legend mr-2">Care</span>
                    Machine wash cold, inside out. Do not bleach. Tumble dry low.
                  </li>
                  <li>
                    <span className="legend mr-2">Print</span>
                    Water-based screen print, cured at 160°C.
                  </li>
                </ul>
              )}
              {tab === "shipping" && (
                <ul className="space-y-2">
                  <li>Dispatched from the Mumbai studio within 48 hours.</li>
                  <li>Metro delivery 2–4 days · Rest of India 4–7 days.</li>
                  <li>Free shipping on orders above ₹2,999. COD available at checkout.</li>
                  <li>Track every order from your account dashboard.</li>
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ---------------- reviews ---------------- */}
      <section className="mt-16 md:mt-24">
        <SectionHead
          index="R"
          legend={`${reviews.length} verified reviews · ${average.toFixed(1)} average`}
          title={
            <>
              Customer <span className="text-dim">Reviews</span>
            </>
          }
          action={
            <button
              onClick={() => setReviewOpen((v) => !v)}
              className="legend legend-light border border-line px-4 py-2 transition-colors hover:border-chalk hover:text-chalk"
            >
              {reviewOpen ? "Close" : "Write a review"}
            </button>
          }
        />

        <AnimatePresence>
          {reviewOpen && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={async (e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                const res = await fetch("/api/reviews", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({
                    productId: product.id,
                    rating: Number(form.get("rating")),
                    title: form.get("title"),
                    body: form.get("body"),
                  }),
                });
                if (res.ok) {
                  toast("Review submitted — thank you");
                  setReviewOpen(false);
                } else {
                  const d = await res.json().catch(() => ({}));
                  toast(d.error ?? "Could not submit review", "err");
                }
              }}
              className="plate mb-8 overflow-hidden"
            >
              <div className="grid gap-4 p-5 md:grid-cols-3">
                <label className="block">
                  <Legend className="mb-2 block">Rating</Legend>
                  <select name="rating" defaultValue="5" className="field">
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} star{n > 1 ? "s" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block md:col-span-2">
                  <Legend className="mb-2 block">Title</Legend>
                  <input name="title" required maxLength={80} className="field" placeholder="Fit, feel, print…" />
                </label>
                <label className="block md:col-span-3">
                  <Legend className="mb-2 block">Review</Legend>
                  <textarea
                    name="body"
                    required
                    rows={3}
                    maxLength={600}
                    className="field resize-none"
                    placeholder="Tell other buyers what stood out."
                  />
                </label>
              </div>
              <div className="flex justify-end border-t border-line px-5 py-3">
                <button
                  type="submit"
                  className="border border-chalk bg-chalk px-5 py-2.5 text-[11px] uppercase tracking-[0.18em] text-ink"
                >
                  Submit review
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {reviews.length === 0 ? (
          <p className="plate p-8 text-center text-sm text-mute">
            No reviews yet — be the first to wear it and tell everyone how it holds up.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="plate p-5">
                <div className="flex items-center justify-between">
                  <span className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        size={12}
                        className={i < r.rating ? "fill-violet-2 text-violet-2" : "text-line"}
                      />
                    ))}
                  </span>
                  <span className="legend tnum">
                    {new Date(r.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
                {r.title && <figcaption className="display mt-3 text-base text-chalk">{r.title}</figcaption>}
                <p className="mt-2 text-sm leading-relaxed text-mute">{r.body}</p>
                <p className="legend legend-light mt-4 border-t border-line pt-3">{r.author}</p>
              </figure>
            ))}
          </div>
        )}
      </section>

      {/* ---------------- related ---------------- */}
      {related.length > 0 && (
        <section className="mt-16 md:mt-24">
          <SectionHead
            index="↑"
            legend="Complete the fit"
            title={
              <>
                You may also <span className="text-dim">like</span>
              </>
            }
          />
          <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
            {related.map((p, i) => (
              <ProductCard key={p.id} p={p} index={i} />
            ))}
          </div>
        </section>
      )}

      {/* size chart */}
      <AnimatePresence>
        {chart && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80"
              onClick={() => setChart(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="plate-raised relative w-full max-w-lg p-6"
            >
              <div className="flex items-center justify-between border-b border-line pb-4">
                <div>
                  <Legend>Measurements in inches</Legend>
                  <h3 className="display mt-2 text-2xl text-chalk">Size chart</h3>
                </div>
                <button onClick={() => setChart(false)} aria-label="Close size chart">
                  <X size={18} className="text-mute" />
                </button>
              </div>
              <table className="mt-4 w-full text-sm">
                <thead>
                  <tr className="border-b border-line">
                    {["Size", "Chest", "Length", "Shoulder"].map((h) => (
                      <th key={h} className="legend py-2 text-left">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {SIZE_CHART.map((row) => (
                    <tr
                      key={row[0]}
                      className={cn(
                        "border-b border-line-soft",
                        row[0] === size && "bg-violet/10 text-chalk"
                      )}
                    >
                      {row.map((cell, i) => (
                        <td key={i} className={cn("tnum py-2.5", i === 0 ? "text-chalk" : "text-mute")}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="legend mt-4">
                Oversized block — size down one if you prefer a regular fit.
              </p>
              <div className="mt-5 flex gap-3">
                <LinkButton href="/contact" variant="outline" size="sm" className="flex-1">
                  Ask the studio
                </LinkButton>
                <button
                  onClick={() => setChart(false)}
                  className="flex-1 border border-chalk bg-chalk py-2.5 text-[11px] uppercase tracking-[0.18em] text-ink"
                >
                  Got it
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function colorHexOf(colors: { name: string; hex: string }[], name: string) {
  return colors.find((c) => c.name === name)?.hex ?? "#111114";
}

type ViewerProps = { kind: "tee" | "hoodie"; color: string; print?: string[] };

function LazyViewer(props: ViewerProps) {
  const [Comp, setComp] = useState<React.ComponentType<ViewerProps> | null>(null);

  useEffect(() => {
    let alive = true;
    import("@/components/three/Scene").then((m) => {
      if (alive) setComp(() => m.ProductViewer as unknown as React.ComponentType<ViewerProps>);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!Comp) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3">
        <span className="lamp" />
        <span className="legend">Loading 3D garment…</span>
      </div>
    );
  }
  return <Comp {...props} />;
}
