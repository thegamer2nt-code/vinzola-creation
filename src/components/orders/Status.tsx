import { cn } from "@/lib/utils";
import { ORDER_STATUSES, type OrderStatus } from "@/db/schema";

export const STATUS_TONE: Record<string, "neutral" | "violet" | "alert" | "success"> = {
  Pending: "neutral",
  Confirmed: "violet",
  Processing: "violet",
  Printing: "violet",
  "Quality Check": "violet",
  Shipped: "violet",
  "Out for Delivery": "violet",
  Delivered: "success",
  Cancelled: "alert",
  Returned: "alert",
};

export function TrackingBar({ status }: { status: string }) {
  const idx = ORDER_STATUSES.indexOf(status as OrderStatus);
  const pct = idx < 0 ? 0 : (idx / (ORDER_STATUSES.length - 1)) * 100;
  return (
    <div className="relative h-1 w-full bg-raise">
      <div
        className={cn(
          "h-full transition-all duration-700",
          status === "Delivered" ? "bg-[#3ddc97]" : "bg-violet"
        )}
        style={{ width: `${pct}%` }}
      />
      <div className="absolute inset-0 flex justify-between">
        {ORDER_STATUSES.map((s, i) => (
          <span key={s} title={s} className={cn("h-1 w-1 rounded-full", i <= idx ? "bg-chalk" : "bg-line")} />
        ))}
      </div>
    </div>
  );
}
