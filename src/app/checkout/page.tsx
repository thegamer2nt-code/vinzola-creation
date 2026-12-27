"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Lock, ShieldCheck, Truck, Banknote, CreditCard } from "lucide-react";
import { useStore } from "@/components/providers";
import { Empty, Legend, LinkButton } from "@/components/ui";
import { FREE_SHIPPING_OVER, formatINR } from "@/lib/utils";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const EMPTY = {
  fullName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
};

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, count, couponCode, applyCoupon, refresh, toast } = useStore();
  const [address, setAddress] = useState(EMPTY);
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [method, setMethod] = useState<"razorpay" | "cod">("razorpay");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [rzpReady, setRzpReady] = useState(false);
  // step 2 unlocks once an address is complete — keeps the header indicator honest
  const [step, setStep] = useState<1 | 2>(1);

  const addressReady =
    Boolean(address.fullName.trim()) &&
    Boolean(address.line1.trim()) &&
    Boolean(address.city.trim()) &&
    /^\d{6}$/.test(address.postalCode.trim());

  useEffect(() => {
    setStep(addressReady && email.trim() ? 2 : 1);
  }, [addressReady, email]);

  useEffect(() => {
    fetch("/api/account/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        if (d.email) setEmail((e) => e || d.email);
        if (d.address) setAddress((a) => ({ ...a, ...d.address }));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (window.Razorpay) {
      setRzpReady(true);
      return;
    }
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => setRzpReady(true);
    s.onerror = () => setRzpReady(false);
    document.body.appendChild(s);
  }, []);

  const discount = 0; // discount is recalculated server-side at order creation
  const payable = Math.max(0, subtotal - discount);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_OVER ? 0 : 99;
  const total = payable + shipping;

  function set<K extends keyof typeof EMPTY>(k: K, v: string) {
    setAddress((a) => ({ ...a, [k]: v }));
  }

  async function apply() {
    if (!code.trim()) return;
    const res = await applyCoupon(code.trim());
    toast(res.message, res.ok ? "ok" : "err");
  }

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ address, email, notes, paymentMethod: method, couponCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Checkout failed");
        setBusy(false);
        return;
      }

      if (method === "razorpay" && data.razorpay) {
        if (!window.Razorpay) {
          setError("Payment window could not load — switch to Cash on Delivery.");
          setBusy(false);
          return;
        }
        const rzp = new window.Razorpay({
          key: data.razorpay.keyId,
          amount: data.razorpay.amount,
          currency: "INR",
          name: "VINZOLA CREATION",
          description: `Order ${data.orderNumber}`,
          order_id: data.razorpay.orderId,
          theme: { color: "#7C5CFF" },
          prefill: { email, name: address.fullName, contact: address.phone },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            const verify = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                orderId: data.orderId,
                ...response,
              }),
            });
            if (verify.ok) {
              await refresh();
              router.push(`/orders?success=${encodeURIComponent(data.orderNumber)}`);
            } else {
              const d = await verify.json().catch(() => ({}));
              setError(d.error ?? "Payment could not be verified");
              setBusy(false);
            }
          },
          modal: {
            ondismiss: () => {
              setBusy(false);
              toast("Payment cancelled — your order is saved as pending", "err");
            },
          },
        });
        rzp.open();
        return;
      }

      await refresh();
      router.push(`/orders?success=${encodeURIComponent(data.orderNumber)}`);
    } catch {
      setError("Network error — please try again");
      setBusy(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-16 md:px-8">
        <header className="border-b border-line pb-6">
          <Legend>Checkout</Legend>
          <h1 className="display mt-3 text-[clamp(2.2rem,6vw,4.5rem)] text-chalk">Nothing to pay</h1>
        </header>
        <div className="mt-8">
          <Empty
            title="Your cart is empty"
            hint="Add a piece before heading to checkout."
            action={<LinkButton href="/shop">Explore Collection</LinkButton>}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8 md:py-14">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <Legend>Secure checkout — 256-bit TLS</Legend>
          <h1 className="display mt-3 text-[clamp(2.2rem,6vw,4.5rem)] text-chalk">Checkout</h1>
        </div>
        <ol className="flex items-center gap-3">
          {(
            [
              [1, "Address"],
              [2, "Payment"],
            ] as [number, string][]
          ).map(([n, label]) => (
            <li key={n} className="flex items-center gap-2">
              <span
                className={`flex h-6 w-6 items-center justify-center border text-[10px] ${
                  step >= n ? "border-chalk bg-chalk text-ink" : "border-line text-mute"
                }`}
              >
                {step > n ? <Check size={11} /> : n}
              </span>
              <span className="legend hidden sm:inline">{label}</span>
              {n === 1 && <span className="h-px w-6 bg-line" />}
            </li>
          ))}
        </ol>
      </header>

      <form onSubmit={placeOrder} className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {/* contact */}
          <section className="border border-line">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <Legend>01 — Contact</Legend>
              <span className="legend">Guest checkout supported</span>
            </div>
            <div className="grid gap-4 p-5 md:grid-cols-2">
              <label className="block md:col-span-2">
                <span className="legend mb-2 block">Email address *</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="field"
                  placeholder="you@example.com"
                />
              </label>
            </div>
          </section>

          {/* address */}
          <section className="border border-line">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <Legend>02 — Shipping address</Legend>
              <span className="legend">India only</span>
            </div>
            <div className="grid gap-4 p-5 md:grid-cols-2">
              <label className="block">
                <span className="legend mb-2 block">Full name *</span>
                <input
                  required
                  value={address.fullName}
                  onChange={(e) => set("fullName", e.target.value)}
                  className="field"
                  placeholder="Aarav Mehta"
                />
              </label>
              <label className="block">
                <span className="legend mb-2 block">Phone *</span>
                <input
                  required
                  value={address.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  className="field"
                  placeholder="+91 98200 00000"
                />
              </label>
              <label className="block md:col-span-2">
                <span className="legend mb-2 block">Address line 1 *</span>
                <input
                  required
                  value={address.line1}
                  onChange={(e) => set("line1", e.target.value)}
                  className="field"
                  placeholder="Flat / house no., street"
                />
              </label>
              <label className="block md:col-span-2">
                <span className="legend mb-2 block">Address line 2</span>
                <input
                  value={address.line2}
                  onChange={(e) => set("line2", e.target.value)}
                  className="field"
                  placeholder="Landmark, area"
                />
              </label>
              <label className="block">
                <span className="legend mb-2 block">City *</span>
                <input
                  required
                  value={address.city}
                  onChange={(e) => set("city", e.target.value)}
                  className="field"
                  placeholder="Mumbai"
                />
              </label>
              <label className="block">
                <span className="legend mb-2 block">State *</span>
                <input
                  required
                  value={address.state}
                  onChange={(e) => set("state", e.target.value)}
                  className="field"
                  placeholder="Maharashtra"
                />
              </label>
              <label className="block">
                <span className="legend mb-2 block">PIN code *</span>
                <input
                  required
                  inputMode="numeric"
                  pattern="\d{6}"
                  value={address.postalCode}
                  onChange={(e) => set("postalCode", e.target.value)}
                  className="field tnum"
                  placeholder="400052"
                />
              </label>
              <label className="block">
                <span className="legend mb-2 block">Country</span>
                <input value="India" readOnly className="field text-mute" />
              </label>
              <label className="block md:col-span-2">
                <span className="legend mb-2 block">Order notes</span>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  maxLength={400}
                  className="field resize-none"
                  placeholder="Delivery instructions, size exchange preference…"
                />
              </label>
            </div>
          </section>

          {/* payment */}
          <section className="border border-line">
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <Legend>03 — Payment method</Legend>
              <span className="flex items-center gap-1.5 legend text-violet-2">
                <Lock size={11} /> Verified server-side
              </span>
            </div>
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMethod("razorpay")}
                disabled={!rzpReady}
                className={`flex items-start gap-3 border p-4 text-left transition-colors disabled:opacity-45 ${
                  method === "razorpay" ? "border-violet bg-violet/10" : "border-line hover:border-mute"
                }`}
              >
                <CreditCard size={16} className="mt-0.5 shrink-0 text-violet-2" />
                <span>
                  <span className="block text-sm text-chalk">UPI · Cards · Net banking</span>
                  <span className="legend mt-1 block">
                    {rzpReady ? "Razorpay secure gateway" : "Gateway unavailable offline"}
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => setMethod("cod")}
                className={`flex items-start gap-3 border p-4 text-left transition-colors ${
                  method === "cod" ? "border-violet bg-violet/10" : "border-line hover:border-mute"
                }`}
              >
                <Banknote size={16} className="mt-0.5 shrink-0 text-violet-2" />
                <span>
                  <span className="block text-sm text-chalk">Cash on Delivery</span>
                  <span className="legend mt-1 block">Pay at your door · ₹0 advance</span>
                </span>
              </button>
            </div>
            <div className="border-t border-line px-5 py-4">
              <div className="flex flex-wrap gap-4">
                {["UPI", "Visa", "Mastercard", "RuPay", "Net banking", "COD"].map((m) => (
                  <span key={m} className="legend">
                    {m}
                  </span>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* summary */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="plate p-5">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <Legend>Order summary</Legend>
              <span className="legend tnum">{count} items</span>
            </div>

            <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
              {items.map((it) => (
                <li key={it.id} className="flex items-center gap-3">
                  <div className="relative h-14 w-12 shrink-0 overflow-hidden border border-line bg-raise">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={it.image || "/images/prod-tee.jpg"} alt="" className="h-full w-full object-cover" />
                    <span className="tnum absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center bg-chalk px-1 text-[9px] font-bold text-ink">
                      {it.quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-chalk">{it.name}</p>
                    <p className="legend mt-0.5">{[it.size, it.color].filter(Boolean).join(" / ")}</p>
                  </div>
                  <span className="tnum text-sm text-chalk">
                    {formatINR(it.unitPrice * it.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex gap-2 border-t border-line pt-4">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="COUPON CODE"
                aria-label="Coupon code"
                className="field tnum flex-1"
              />
              <button
                type="button"
                onClick={apply}
                className="border border-line px-4 text-[10px] uppercase tracking-[0.16em] text-mute transition-colors hover:border-chalk hover:text-chalk"
              >
                Apply
              </button>
            </div>
            {couponCode && (
              <p className="legend mt-2 text-violet-2">{couponCode} applied at payment</p>
            )}

            <dl className="mt-4 space-y-2.5 border-t border-line pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-mute">Subtotal</dt>
                <dd className="tnum text-chalk">{formatINR(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-mute">Delivery</dt>
                <dd className="tnum text-chalk">
                  {shipping === 0 ? "FREE" : formatINR(shipping)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-line pt-3">
                <dt className="legend">Total payable</dt>
                <dd className="tnum display text-3xl text-chalk">{formatINR(total)}</dd>
              </div>
            </dl>

            {error && (
              <p className="mt-4 border border-alert/50 bg-alert/10 px-3 py-2.5 text-xs text-alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="mt-5 flex w-full items-center justify-center gap-2 border border-chalk bg-chalk py-4 text-[12px] font-medium uppercase tracking-[0.2em] text-ink transition-all hover:bg-white disabled:opacity-50"
            >
              {busy ? (
                "Processing…"
              ) : method === "razorpay" ? (
                <>
                  <Lock size={14} /> Pay {formatINR(total)}
                </>
              ) : (
                <>
                  <Check size={14} /> Place order · COD
                </>
              )}
            </button>

            <ul className="mt-4 space-y-2 border-t border-line pt-4">
              {[
                [ShieldCheck, "Payments verified on our server"],
                [Truck, "Dispatched within 48 hours"],
              ].map(([Icon, text], i) => {
                const I = Icon as typeof ShieldCheck;
                return (
                  <li key={i} className="flex items-center gap-2.5 text-[11px] text-mute">
                    <I size={13} className="shrink-0 text-violet-2" />
                    {text as string}
                  </li>
                );
              })}
            </ul>

            <p className="legend mt-4 leading-relaxed">
              By placing this order you agree to our terms, returns policy and privacy notice.
            </p>
          </div>

          <Link
            href="/cart"
            className="legend legend-light mt-4 block text-center hover:text-violet-2"
          >
            ← Back to cart
          </Link>
        </aside>
      </form>
    </div>
  );
}
