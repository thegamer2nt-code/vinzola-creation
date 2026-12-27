"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Base = {
  children: React.ReactNode;
  className?: string;
  variant?: "solid" | "outline" | "ghost" | "violet";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
};

const sizes = {
  sm: "h-9 px-4 text-[11px]",
  md: "h-11 px-6 text-[12px]",
  lg: "h-14 px-8 text-[13px]",
};

const variants = {
  solid:
    "bg-chalk text-ink hover:bg-white border border-chalk hover:-translate-y-px active:translate-y-0",
  outline:
    "bg-transparent text-chalk border border-line hover:border-chalk hover:bg-white/[0.04]",
  ghost: "bg-transparent text-mute border border-transparent hover:text-chalk",
  violet:
    "bg-violet text-white border border-violet hover:bg-[#6a4aff] hover:-translate-y-px active:translate-y-0",
};

export function Button({
  children,
  className,
  variant = "solid",
  size = "md",
  loading,
  ...rest
}: Base & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      disabled={loading || rest.disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-sans font-medium uppercase tracking-[0.18em] transition-all duration-200 ease-out disabled:opacity-45 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet focus-visible:ring-offset-2 focus-visible:ring-offset-ink",
        sizes[size],
        variants[variant],
        className
      )}
    >
      {loading && <Loader2 size={14} className="animate-spin" />}
      {children}
    </button>
  );
}

export function LinkButton({
  href,
  children,
  className,
  variant = "solid",
  size = "md",
  ...rest
}: Base & { href: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <Link
      href={href}
      {...rest}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-sans font-medium uppercase tracking-[0.18em] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet focus-visible:ring-offset-2 focus-visible:ring-offset-ink",
        sizes[size],
        variants[variant],
        className
      )}
    >
      {children}
    </Link>
  );
}

export function Legend({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <span className={cn("legend", className)}>{children}</span>;
}

export function Lamp({ className }: { className?: string }) {
  return <span className={cn("lamp inline-block shrink-0", className)} />;
}

/** Section header: index number, silkscreen legend, oversized display title. */
export function SectionHead({
  index,
  legend,
  title,
  action,
  className,
}: {
  index: string;
  legend: string;
  title: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-8 md:mb-12", className)}>
      <div className="flex items-end justify-between gap-6 border-b border-line pb-4">
        <div className="flex items-baseline gap-4 min-w-0">
          <span className="legend tnum shrink-0">{index}</span>
          <span className="legend legend-light truncate">{legend}</span>
        </div>
        {action}
      </div>
      <h2 className="display mt-5 text-[clamp(2rem,5.4vw,4.25rem)] text-chalk">{title}</h2>
    </div>
  );
}

export function Tag({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "violet" | "alert" | "success";
  className?: string;
}) {
  const tones = {
    neutral: "border-line text-mute",
    violet: "border-violet/50 text-violet-2 bg-violet/10",
    alert: "border-alert/50 text-alert bg-alert/10",
    success: "border-[#3ddc97]/40 text-[#3ddc97] bg-[#3ddc97]/10",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 border px-2 py-1 text-[9px] font-medium uppercase tracking-[0.2em]",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Empty({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="plate flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="legend mb-3">No records</div>
      <p className="display text-2xl text-chalk">{title}</p>
      {hint && <p className="mt-3 max-w-sm text-sm text-mute">{hint}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
