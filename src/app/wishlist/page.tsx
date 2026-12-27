"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ProductMeta } from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";
import { Empty, Legend, LinkButton } from "@/components/ui";

export default function WishlistPage() {
  const [items, setItems] = useState<ProductMeta[] | null>(null);
  const [authed, setAuthed] = useState(true);

  useEffect(() => {
    fetch("/api/wishlist", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setItems(d.items ?? []);
        if (d.requiresAuth) setAuthed(false);
      })
      .catch(() => setItems([]));
  }, []);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8 md:py-14">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <Legend>Saved pieces</Legend>
          <h1 className="display mt-3 text-[clamp(2.2rem,6vw,4.5rem)] text-chalk">Wishlist</h1>
        </div>
        <Link href="/shop" className="legend legend-light hover:text-violet-2">
          Continue shopping →
        </Link>
      </header>

      <div className="mt-8">
        {items === null ? (
          <div className="legend py-20 text-center">Loading wishlist…</div>
        ) : !authed ? (
          <Empty
            title="Sign in to see your wishlist"
            hint="Your saved pieces are tied to your VINZOLA CREATION account."
            action={
              <div className="flex gap-3">
                <LinkButton href="/login?next=/wishlist" size="sm">
                  Sign in
                </LinkButton>
                <LinkButton href="/register?next=/wishlist" size="sm" variant="outline">
                  Create account
                </LinkButton>
              </div>
            }
          />
        ) : items.length === 0 ? (
          <Empty
            title="Nothing saved yet"
            hint="Tap the heart on any product and it lands here."
            action={<LinkButton href="/shop">Explore Collection</LinkButton>}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
            {items.map((p, i) => (
              <ProductCard key={p.id} p={p} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
