import { clsx, type ClassValue } from "./clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatINR(value: number) {
  const n = Number.isFinite(value) ? value : 0;
  return "₹" + Math.round(n).toLocaleString("en-IN");
}

export function formatDate(d: string | Date) {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(d: string | Date) {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export function orderNumber() {
  const t = Date.now().toString(36).toUpperCase();
  const r = Math.floor(Math.random() * 46656)
    .toString(36)
    .toUpperCase()
    .padStart(3, "0");
  return `VC-${t}${r}`;
}

export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;

export const GARMENTS = [
  { id: "oversized-tee", label: "Oversized T-Shirt", price: 1299 },
  { id: "printed-tee", label: "Printed T-Shirt", price: 1499 },
  { id: "sweatshirt", label: "Premium Sweatshirt", price: 2499 },
  { id: "hoodie", label: "Premium Hoodie", price: 2999 },
] as const;

export const GARMENT_COLORS = [
  { name: "Matte Black", hex: "#0C0C0F" },
  { name: "Charcoal", hex: "#2A2A31" },
  { name: "Bone White", hex: "#EDEDE8" },
  { name: "Ash Grey", hex: "#8A8A93" },
  { name: "Deep Violet", hex: "#3B2E7A" },
  { name: "Olive Drab", hex: "#3E4232" },
];

export const FONTS = [
  { id: "Archivo Black", label: "Archivo Black", stack: "'Archivo Black', sans-serif" },
  { id: "Space Grotesk", label: "Space Grotesk", stack: "'Space Grotesk', sans-serif" },
  { id: "Bebas Neue", label: "Bebas Neue", stack: "'Bebas Neue', sans-serif" },
  { id: "Anton", label: "Anton", stack: "'Anton', sans-serif" },
  { id: "DM Serif Display", label: "DM Serif", stack: "'DM Serif Display', serif" },
  { id: "Space Mono", label: "Space Mono", stack: "'Space Mono', monospace" },
];

export const TEXT_COLORS = [
  "#F4F4F5",
  "#0C0C0F",
  "#C9C9D0",
  "#7C5CFF",
  "#FF4D2E",
  "#B7F34A",
];

export const SHIPPING_FLAT = 99;
export const FREE_SHIPPING_OVER = 2999;

export function shippingFor(subtotalAfterDiscount: number) {
  if (subtotalAfterDiscount <= 0) return 0;
  return subtotalAfterDiscount >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FLAT;
}

export function discountFromCoupon(
  subtotal: number,
  type: string,
  value: number,
  maxDiscount?: number | null
) {
  let d = type === "percent" ? Math.round((subtotal * value) / 100) : value;
  if (type === "percent" && maxDiscount) d = Math.min(d, maxDiscount);
  return Math.max(0, Math.min(d, subtotal));
}

export function isValidEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
}

export function safeJson<T>(v: unknown, fallback: T): T {
  if (v === null || v === undefined) return fallback;
  if (typeof v === "string") {
    try {
      return JSON.parse(v) as T;
    } catch {
      return fallback;
    }
  }
  return v as T;
}
