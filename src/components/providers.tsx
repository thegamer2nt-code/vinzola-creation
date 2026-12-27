"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export type CartItem = {
  id: string;
  productId: string | null;
  variantId: string | null;
  designId: string | null;
  name: string;
  size: string;
  color: string;
  image: string;
  unitPrice: number;
  quantity: number;
  side: string;
  slug: string | null;
  stock: number | null;
};

type Toast = { id: number; message: string; tone: "ok" | "err" };

type Store = {
  items: CartItem[];
  subtotal: number;
  count: number;
  couponCode: string | null;
  loading: boolean;
  drawerOpen: boolean;
  setDrawerOpen: (v: boolean) => void;
  refresh: () => Promise<void>;
  add: (item: Record<string, unknown>) => Promise<void>;
  update: (id: string, quantity: number) => Promise<void>;
  remove: (id: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<{ ok: boolean; message: string }>;
  wishlist: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  toasts: Toast[];
  toast: (message: string, tone?: "ok" | "err") => void;
};

const StoreCtx = createContext<Store | null>(null);

export function useStore() {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [subtotal, setSubtotal] = useState(0);
  const [count, setCount] = useState(0);
  const [couponCode, setCoupon] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);

  const toast = useCallback((message: string, tone: "ok" | "err" = "ok") => {
    const id = ++seq.current;
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.items ?? []);
      setSubtotal(data.subtotal ?? 0);
      setCount(data.count ?? 0);
      setCoupon(data.couponCode ?? null);
    } catch {
      /* network hiccup — keep last known cart */
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    try {
      const res = await fetch("/api/wishlist", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setWishlist((data.items ?? []).map((p: { id: string }) => p.id));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    void refresh();
    void refreshWishlist();
  }, [refresh, refreshWishlist]);

  const add = useCallback(
    async (item: Record<string, unknown>) => {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(item),
      });
      if (!res.ok) {
        toast("Could not add that item", "err");
        return;
      }
      const data = await res.json();
      setItems(data.items ?? []);
      setSubtotal(data.subtotal ?? 0);
      setCount(data.count ?? 0);
      setDrawerOpen(true);
      toast("Added to cart");
    },
    [toast]
  );

  const update = useCallback(async (id: string, quantity: number) => {
    const res = await fetch("/api/cart", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, quantity }),
    });
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
      setSubtotal(data.subtotal ?? 0);
      setCount(data.count ?? 0);
    }
  }, []);

  const remove = useCallback(async (id: string) => {
    const res = await fetch(`/api/cart?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
      setSubtotal(data.subtotal ?? 0);
      setCount(data.count ?? 0);
    }
  }, []);

  const applyCoupon = useCallback(
    async (code: string) => {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code, subtotal }),
      });
      const data = await res.json().catch(() => ({ ok: false, message: "Invalid code" }));
      if (data.ok) setCoupon(code.toUpperCase());
      return { ok: !!data.ok, message: data.message ?? "Invalid code" };
    },
    [subtotal]
  );

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      if (res.status === 401) {
        toast("Sign in to save to your wishlist", "err");
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setWishlist((w) =>
        data.active ? Array.from(new Set([...w, productId])) : w.filter((x) => x !== productId)
      );
      toast(data.active ? "Saved to wishlist" : "Removed from wishlist");
    },
    [toast]
  );

  const value = useMemo<Store>(
    () => ({
      items,
      subtotal,
      count,
      couponCode,
      loading,
      drawerOpen,
      setDrawerOpen,
      refresh,
      add,
      update,
      remove,
      applyCoupon,
      wishlist,
      toggleWishlist,
      toasts,
      toast,
    }),
    [
      items,
      subtotal,
      count,
      couponCode,
      loading,
      drawerOpen,
      refresh,
      add,
      update,
      remove,
      applyCoupon,
      wishlist,
      toggleWishlist,
      toasts,
      toast,
    ]
  );

  return (
    <StoreCtx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[120] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-3 border px-4 py-3 text-[11px] font-medium uppercase tracking-[0.18em] shadow-2xl backdrop-blur ${
              t.tone === "err"
                ? "border-alert/60 bg-[#1a0f0c]/95 text-alert"
                : "border-line bg-[#101013]/95 text-chalk"
            }`}
            style={{ animation: "toast-in .28s ease-out" }}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${t.tone === "err" ? "bg-alert" : "bg-violet"}`}
            />
            {t.message}
          </div>
        ))}
      </div>
    </StoreCtx.Provider>
  );
}
