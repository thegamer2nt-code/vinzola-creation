import { NextRequest, NextResponse } from "next/server";
import { and, eq, lte, gte, or, sql, isNull } from "drizzle-orm";
import { db } from "@/db";
import { coupons } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { code, subtotal } = await req.json();
    const normalized = String(code ?? "").trim().toUpperCase();
    if (!normalized) return NextResponse.json({ ok: false, message: "Enter a code" });

    const rows = await db.select().from(coupons).where(eq(coupons.code, normalized)).limit(1);
    const c = rows[0];
    if (!c) return NextResponse.json({ ok: false, message: "This code does not exist" });

    const now = new Date();
    if (!c.isActive) return NextResponse.json({ ok: false, message: "This code is disabled" });
    if (c.startsAt && c.startsAt > now)
      return NextResponse.json({ ok: false, message: "This code is not active yet" });
    if (c.endsAt && c.endsAt < now)
      return NextResponse.json({ ok: false, message: "This code has expired" });
    if (c.maxUses > 0 && c.usedCount >= c.maxUses)
      return NextResponse.json({ ok: false, message: "This code has been fully redeemed" });

    const sub = Number(subtotal ?? 0);
    if (sub < c.minOrder)
      return NextResponse.json({
        ok: false,
        message: `Add ${c.minOrder - sub} more to use ${c.code}`,
      });

    let value = c.type === "percent" ? Math.round((sub * c.value) / 100) : c.value;
    if (c.type === "percent" && c.maxDiscount) value = Math.min(value, c.maxDiscount);
    value = Math.min(value, sub);

    return NextResponse.json({
      ok: true,
      code: c.code,
      message: `${c.code} applied — you save ₹${value}`,
      discount: value,
      type: c.type,
      value: c.value,
      description: c.description,
    });
  } catch {
    return NextResponse.json({ ok: false, message: "Could not validate code" }, { status: 500 });
  }
}
