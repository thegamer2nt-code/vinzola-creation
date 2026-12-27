"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  Palette,
  Users,
  Boxes,
  Ticket,
  BarChart3,
  LogOut,
  ArrowLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";

const LINKS = [
  ["/admin", "Overview", LayoutDashboard],
  ["/admin/products", "Products", Package],
  ["/admin/orders", "Orders", ClipboardList],
  ["/admin/custom-prints", "Custom Printing", Palette],
  ["/admin/customers", "Customers", Users],
  ["/admin/inventory", "Inventory", Boxes],
  ["/admin/coupons", "Marketing", Ticket],
  ["/admin/reports", "Reports", BarChart3],
] as const;

export function AdminNav({ email }: { email: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <>
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-[220px] flex-col border-r border-line bg-[#0a0a0c] lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-line px-5">
          <span className="lamp" />
          <div>
            <p className="display text-sm text-chalk">VINZOLA CREATION</p>
            <p className="legend text-[8px]">Admin console</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-3">
          {LINKS.map(([href, label, Icon]) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 border-l-2 px-5 py-2.5 text-[11px] uppercase tracking-[0.14em] transition-colors",
                  active
                    ? "border-violet bg-raise text-chalk"
                    : "border-transparent text-mute hover:text-chalk"
                )}
              >
                <Icon size={14} className={active ? "text-violet-2" : "text-dim"} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-line p-4">
          <p className="legend truncate">{email}</p>
          <div className="mt-3 flex gap-2">
            <Link
              href="/"
              className="flex flex-1 items-center justify-center gap-1.5 border border-line py-2 text-[9px] uppercase tracking-[0.14em] text-mute hover:text-chalk"
            >
              <ArrowLeft size={11} /> Store
            </Link>
            <button
              onClick={logout}
              className="flex flex-1 items-center justify-center gap-1.5 border border-line py-2 text-[9px] uppercase tracking-[0.14em] text-alert hover:border-alert"
            >
              <LogOut size={11} /> Exit
            </button>
          </div>
        </div>
      </aside>

      {/* mobile nav */}
      <div className="sticky top-0 z-40 border-b border-line bg-[#0a0a0c]/95 backdrop-blur lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <span className="flex items-center gap-2">
            <span className="lamp" />
            <span className="display text-sm text-chalk">VINZOLA · ADMIN</span>
          </span>
          <button
            onClick={logout}
            className="flex items-center gap-1.5 border border-line px-3 py-1.5 text-[9px] uppercase tracking-[0.14em] text-alert"
          >
            <LogOut size={11} /> Exit
          </button>
        </div>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-2">
          {LINKS.map(([href, label, Icon]) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 border px-3 py-2 text-[9px] uppercase tracking-[0.14em]",
                  active ? "border-violet text-chalk" : "border-line text-mute"
                )}
              >
                <Icon size={12} /> {label}
              </Link>
            );
          })}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-1.5 border border-line px-3 py-2 text-[9px] uppercase tracking-[0.14em] text-mute"
          >
            <ArrowLeft size={12} /> Store
          </Link>
        </nav>
      </div>
    </>
  );
}
