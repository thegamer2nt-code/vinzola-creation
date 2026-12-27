"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, Plus } from "lucide-react";
import { useStore } from "@/components/providers";
import { Tag } from "@/components/ui";
import { cn, formatINR } from "@/lib/utils";
import type { ProductMeta } from "@/lib/catalog";

export function ProductCard({
  p,
  index = 0,
  className,
}: {
  p: ProductMeta;
  index?: number;
  className?: string;
}) {
  const { add, wishlist, toggleWishlist } = useStore();
  const saved = wishlist.includes(p.id);

  return (
    <article
      className={cn(
        "group relative flex flex-col border border-line bg-panel transition-colors duration-300 hover:border-[#3a3a44]",
        className
      )}
    >
      <Link
        href={`/product/${p.slug}`}
        className="relative block aspect-[4/5] overflow-hidden bg-[#0c0c0f]"
      >
        <Image
          src={p.image}
          alt={p.name}
          fill
          sizes="(max-width: 768px) 50vw, 33vw"
          className="object-cover opacity-95 transition-all duration-700 ease-out group-hover:scale-[1.04] group-hover:opacity-100"
        />
        {p.images[1] && (
          <Image
            src={p.images[1]}
            alt=""
            fill
            sizes="(max-width: 768px) 50vw, 33vw"
            className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
        <span className="legend tnum absolute left-3 top-3 text-[9px] text-mute">
          {String(index + 1).padStart(2, "0")} / {p.sku}
        </span>
        {p.discountPercent > 0 && (
          <span className="absolute right-3 top-3 border border-alert/60 bg-black/70 px-2 py-1 text-[9px] font-bold tracking-[0.16em] text-alert">
            −{p.discountPercent}%
          </span>
        )}
        {p.totalStock === 0 && (
          <span className="absolute inset-x-0 bottom-0 bg-black/85 py-2 text-center text-[10px] uppercase tracking-[0.24em] text-mute">
            Sold out
          </span>
        )}
      </Link>

      <button
        onClick={() => toggleWishlist(p.id)}
        aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
        className={cn(
          "absolute right-3 top-14 z-10 flex h-8 w-8 items-center justify-center border backdrop-blur transition-all",
          saved
            ? "border-violet bg-violet/20 text-violet-2"
            : "border-line bg-black/50 text-mute opacity-0 hover:text-chalk group-hover:opacity-100"
        )}
      >
        <Heart size={14} fill={saved ? "currentColor" : "none"} />
      </button>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="legend truncate">{p.categoryName ?? p.collection}</span>
          <span className="flex items-center gap-1">
            {p.colors.slice(0, 3).map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="h-2.5 w-2.5 rounded-full border border-line"
                style={{ background: c.hex }}
              />
            ))}
          </span>
        </div>

        <Link href={`/product/${p.slug}`} className="mt-2 block">
          <h3 className="display text-lg leading-tight text-chalk transition-colors group-hover:text-violet-2">
            {p.name}
          </h3>
        </Link>
        <p className="mt-1 text-xs text-dim">{p.subtitle}</p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div className="flex items-baseline gap-2">
            <span className="tnum text-base font-medium text-chalk">{formatINR(p.price)}</span>
            {p.compareAtPrice && (
              <span className="tnum text-xs text-dim line-through">
                {formatINR(p.compareAtPrice)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {p.totalStock > 0 && p.totalStock < 12 && (
              <Tag tone="alert" className="hidden sm:inline-flex">
                {p.totalStock} left
              </Tag>
            )}
            <button
              onClick={() =>
                add({
                  productId: p.id,
                  name: p.name,
                  unitPrice: p.price,
                  image: p.image,
                  size: p.sizes.includes("M") ? "M" : p.sizes[0] ?? "",
                  color: p.colors[0]?.name ?? "",
                  quantity: 1,
                })
              }
              aria-label={`Add ${p.name} to cart`}
              disabled={p.totalStock === 0}
              className="flex h-8 w-8 items-center justify-center border border-line text-mute transition-all hover:border-chalk hover:text-chalk disabled:opacity-30"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProductRow({ products }: { products: ProductMeta[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
      {products.map((p, i) => (
        <ProductCard key={p.id} p={p} index={i} />
      ))}
    </div>
  );
}
