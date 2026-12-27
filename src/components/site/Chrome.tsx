"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Menu,
  X,
  ShoppingBag,
  Heart,
  User,
  Search,
  Minus,
  Plus,
  Trash2,
  ArrowRight,
} from "lucide-react";
import { BrandLockup, VCMonogram } from "@/components/brand/Logo";
import { LinkButton, Lamp } from "@/components/ui";
import { useStore } from "@/components/providers";
import { cn, formatINR } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/shop?category=oversized-tees", label: "Oversized T-Shirts" },
  { href: "/shop?category=hoodies", label: "Hoodies" },
  { href: "/shop?category=sweatshirts", label: "Sweatshirts" },
  { href: "/custom", label: "Custom Printing" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

const TICKER = [
  "WEAR YOUR IDENTITY",
  "FREE SHIPPING OVER ₹2,999",
  "SS26 — LOT 001 NOW LIVE",
  "CUSTOM PRINTING STUDIO OPEN",
  "DESIGNED · PRINTED · SHIPPED FROM INDIA",
];

export function SideRail() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((v) => v + 1), 3200);
    return () => clearInterval(t);
  }, []);
  return (
    <aside className="fixed left-0 top-0 z-50 hidden h-screen w-14 flex-col items-center justify-between border-r border-line bg-[#0a0a0c] py-5 lg:flex">
      <Link href="/" aria-label="VINZOLA CREATION home" className="text-chalk hover:text-violet-2 transition-colors">
        <VCMonogram size={26} />
      </Link>
      <div className="flex flex-1 items-center justify-center">
        <span
          className="legend whitespace-nowrap"
          style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
        >
          {TICKER[tick % TICKER.length]} &nbsp;·&nbsp; VINZOLA CREATION &nbsp;·&nbsp; SS26
        </span>
      </div>
      <div className="flex flex-col items-center gap-3">
        <Lamp />
        <span className="legend tnum" style={{ writingMode: "vertical-rl" }}>
          LOT 001
        </span>
      </div>
    </aside>
  );
}

function CartDrawer() {
  const { items, subtotal, count, drawerOpen, setDrawerOpen, update, remove, loading } = useStore();
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  return (
    <>
      <div
        onClick={() => setDrawerOpen(false)}
        className={cn(
          "fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm transition-opacity duration-300",
          drawerOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />
      <div
        className={cn(
          "fixed right-0 top-0 z-[95] flex h-full w-full max-w-[420px] flex-col border-l border-line bg-[#0b0b0e] transition-transform duration-400 ease-out",
          drawerOpen ? "translate-x-0" : "translate-x-full"
        )}
        style={{ transitionTimingFunction: "cubic-bezier(.22,1,.36,1)" }}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="flex items-baseline gap-3">
            <span className="legend">Cart</span>
            <span className="display text-xl text-chalk tnum">{count}</span>
          </div>
          <button
            onClick={() => setDrawerOpen(false)}
            aria-label="Close cart"
            className="text-mute transition-colors hover:text-chalk"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5">
          {loading ? (
            <div className="legend py-10 text-center">Loading…</div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-center">
              <ShoppingBag size={26} className="text-line" />
              <p className="display mt-4 text-lg text-chalk">Your cart is empty</p>
              <p className="mt-2 text-sm text-mute">Add something worth wearing.</p>
              <LinkButton href="/shop" size="sm" variant="outline" className="mt-6">
                Explore Collection
              </LinkButton>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {items.map((it) => (
                <li key={it.id} className="flex gap-4 py-4">
                  <div className="relative h-24 w-20 shrink-0 overflow-hidden border border-line bg-raise">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={it.image || "/images/prod-tee.jpg"}
                      alt={it.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-chalk">{it.name}</p>
                    <p className="legend mt-1">
                      {[it.size, it.color, it.side !== "front" ? it.side : ""]
                        .filter(Boolean)
                        .join(" / ") || "One size"}
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center border border-line">
                        <button
                          aria-label="Decrease quantity"
                          onClick={() => update(it.id, it.quantity - 1)}
                          className="px-2 py-1 text-mute hover:text-chalk"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="tnum w-6 text-center text-xs text-chalk">{it.quantity}</span>
                        <button
                          aria-label="Increase quantity"
                          onClick={() => update(it.id, it.quantity + 1)}
                          className="px-2 py-1 text-mute hover:text-chalk"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                      <span className="tnum text-sm text-chalk">
                        {formatINR(it.unitPrice * it.quantity)}
                      </span>
                    </div>
                  </div>
                  <button
                    aria-label="Remove item"
                    onClick={() => remove(it.id)}
                    className="self-start text-dim transition-colors hover:text-alert"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-line px-5 py-5">
            <div className="flex items-center justify-between">
              <span className="legend">Subtotal</span>
              <span className="tnum display text-2xl text-chalk">{formatINR(subtotal)}</span>
            </div>
            <p className="legend mt-2">Shipping &amp; discounts calculated at checkout</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <LinkButton href="/cart" variant="outline" size="sm">
                View Cart
              </LinkButton>
              <LinkButton href="/checkout" size="sm">
                Checkout
              </LinkButton>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export function Header() {
  const pathname = usePathname();
  const { count, setDrawerOpen, wishlist } = useStore();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <>
      <div className="relative z-40 border-b border-line bg-[#0a0a0c]">
        <div className="flex h-8 items-center justify-center overflow-hidden px-4">
          <span className="legend legend-light truncate text-center">
            {TICKER[0]} &nbsp;·&nbsp; FREE SHIPPING OVER ₹2,999 &nbsp;·&nbsp; CUSTOM PRINTING STUDIO
            OPEN
          </span>
        </div>
      </div>

      <header
        className={cn(
          "sticky top-0 z-50 border-b transition-all duration-300",
          scrolled
            ? "border-line bg-[#08080a]/85 backdrop-blur-xl"
            : "border-transparent bg-transparent"
        )}
      >
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-6 px-4 md:px-8">
          <Link href="/" className="shrink-0">
            <BrandLockup size={34} />
          </Link>

          <nav className="hidden items-center gap-6 xl:flex">
            {NAV.map((n) => {
              const active = pathname === n.href.split("?")[0] && n.href === pathname;
              return (
                <Link
                  key={n.label}
                  href={n.href}
                  className={cn(
                    "relative whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.16em] transition-colors",
                    active ? "text-chalk" : "text-mute hover:text-chalk"
                  )}
                >
                  {n.label}
                  {active && (
                    <span className="absolute -bottom-1.5 left-0 h-px w-full bg-violet" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1 sm:gap-3">
            <Link
              href="/shop"
              aria-label="Search products"
              className="hidden h-9 w-9 items-center justify-center text-mute transition-colors hover:text-chalk sm:flex"
            >
              <Search size={17} />
            </Link>
            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative flex h-9 w-9 items-center justify-center text-mute transition-colors hover:text-chalk"
            >
              <Heart size={17} />
              {wishlist.length > 0 && (
                <span className="tnum absolute right-0.5 top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-violet px-1 text-[8px] font-bold text-white">
                  {wishlist.length}
                </span>
              )}
            </Link>
            <Link
              href="/account"
              aria-label="My account"
              className="flex h-9 w-9 items-center justify-center text-mute transition-colors hover:text-chalk"
            >
              <User size={17} />
            </Link>
            <button
              onClick={() => setDrawerOpen(true)}
              aria-label={`Cart, ${count} items`}
              className="relative flex h-9 w-9 items-center justify-center text-mute transition-colors hover:text-chalk"
            >
              <ShoppingBag size={17} />
              {count > 0 && (
                <span className="tnum absolute right-0 top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-chalk px-1 text-[8px] font-bold text-ink">
                  {count}
                </span>
              )}
            </button>
            <button
              onClick={() => setOpen((v) => !v)}
              aria-label="Menu"
              className="flex h-9 w-9 items-center justify-center text-chalk xl:hidden"
            >
              {open ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>

        {open && (
          <div className="max-h-[calc(100vh-6rem)] overflow-y-auto border-t border-line bg-[#08080a]/97 backdrop-blur-xl xl:hidden">
            <nav className="mx-auto max-w-[1600px] px-4 py-4 md:px-8">
              {NAV.map((n, i) => (
                <Link
                  key={n.label}
                  href={n.href}
                  className="flex items-center justify-between border-b border-line-soft py-3.5 text-sm uppercase tracking-[0.14em] text-chalk"
                >
                  <span className="flex items-center gap-4">
                    <span className="legend tnum">{String(i + 1).padStart(2, "0")}</span>
                    {n.label}
                  </span>
                  <ArrowRight size={14} className="text-dim" />
                </Link>
              ))}
              <div className="mt-5 grid grid-cols-2 gap-3">
                <LinkButton href="/account" variant="outline" size="sm">
                  My Account
                </LinkButton>
                <LinkButton href="/custom" size="sm">
                  Create Design
                </LinkButton>
              </div>
            </nav>
          </div>
        )}
      </header>
      <CartDrawer />
    </>
  );
}

export function ToastSpacer() {
  return null;
}

export function Footer() {
  const { toast } = useStore();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  async function subscribe(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      toast(data.message ?? "Subscribed", res.ok ? "ok" : "err");
      if (res.ok) setEmail("");
    } finally {
      setBusy(false);
    }
  }

  const cols = [
    {
      title: "Shop",
      links: [
        ["New Arrivals", "/shop?sort=newest"],
        ["Best Sellers", "/shop?sort=bestselling"],
        ["Oversized T-Shirts", "/shop?category=oversized-tees"],
        ["Hoodies", "/shop?category=hoodies"],
        ["Sweatshirts", "/shop?category=sweatshirts"],
        ["Limited Edition", "/shop?collection=limited"],
      ],
    },
    {
      title: "Studio",
      links: [
        ["Custom Printing", "/custom"],
        ["Design Studio", "/custom"],
        ["Bulk Orders", "/contact"],
        ["Size Guide", "/shop"],
        ["Order Tracking", "/orders"],
      ],
    },
    {
      title: "Company",
      links: [
        ["About Us", "/about"],
        ["Contact", "/contact"],
        ["My Account", "/account"],
        ["Wishlist", "/wishlist"],
        ["Admin Panel", "/admin"],
      ],
    },
  ];

  return (
    <footer className="relative border-t border-line bg-[#0a0a0c]">
      <div className="mx-auto max-w-[1600px] px-4 md:px-8">
        <div className="grid gap-12 py-14 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <BrandLockup size={44} />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-mute">
              VINZOLA CREATION is a custom streetwear house. Heavyweight blanks, hand-pulled
              prints and a studio that treats clothing like equipment.
            </p>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
              <a
                href="https://wa.me/919820000001?text=Hi%20VINZOLA%20CREATION"
                target="_blank"
                rel="noreferrer"
                className="legend legend-light transition-colors hover:text-violet-2"
              >
                WhatsApp Support
              </a>
              <a
                href="mailto:studio@vinzolacreation.com"
                className="legend legend-light transition-colors hover:text-violet-2"
              >
                studio@vinzolacreation.com
              </a>
            </div>
          </div>

          {cols.map((c) => (
            <div key={c.title}>
              <p className="legend border-b border-line pb-3">{c.title}</p>
              <ul className="mt-4 space-y-2.5">
                {c.links.map(([label, href]) => (
                  <li key={label}>
                    <Link
                      href={href}
                      className="text-sm text-mute transition-colors hover:text-chalk"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="grid gap-6 border-t border-line py-8 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="legend">Newsletter — drop alerts only</p>
            <p className="mt-2 text-sm text-mute">
              One email per drop. Nothing else, ever.
            </p>
          </div>
          <form onSubmit={subscribe} className="flex w-full gap-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="field flex-1"
              aria-label="Email address"
            />
            <button
              type="submit"
              disabled={busy}
              className="shrink-0 border border-chalk bg-chalk px-6 text-[11px] font-medium uppercase tracking-[0.18em] text-ink transition-all hover:bg-white disabled:opacity-50"
            >
              {busy ? "…" : "Subscribe"}
            </button>
          </form>
        </div>

        <div className="flex flex-col gap-3 border-t border-line py-6 md:flex-row md:items-center md:justify-between">
          <p className="legend">
            © {new Date().getFullYear()} VINZOLA CREATION — Wear Your Identity
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <span className="legend">UPI</span>
            <span className="legend">Visa</span>
            <span className="legend">Mastercard</span>
            <span className="legend">Net Banking</span>
            <span className="legend">Cash on Delivery</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
