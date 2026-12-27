import { NextRequest, NextResponse } from "next/server";
import { desc, eq, or, isNull, and } from "drizzle-orm";
import { db } from "@/db";
import { customDesigns } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { getSessionId } from "@/lib/cart";

export const dynamic = "force-dynamic";

const GARMENTS = ["oversized-tee", "printed-tee", "sweatshirt", "hoodie"];

async function ownerFilter() {
  const user = await getSessionUser();
  const sid = await getSessionId();
  return { user, sid };
}

export async function GET() {
  const { user, sid } = await ownerFilter();
  const conds = user
    ? eq(customDesigns.userId, user.id)
    : sid
      ? eq(customDesigns.sessionId, sid)
      : null;
  if (!conds) return NextResponse.json({ items: [] });

  const rows = await db
    .select()
    .from(customDesigns)
    .where(conds)
    .orderBy(desc(customDesigns.updatedAt))
    .limit(50);
  return NextResponse.json({ items: rows });
}

export async function POST(req: NextRequest) {
  const { user, sid } = await ownerFilter();
  const body = await req.json();

  const garment = GARMENTS.includes(String(body.garment)) ? String(body.garment) : "oversized-tee";
  const side = body.side === "back" ? "back" : "front";
  const layers = Array.isArray(body.layers) ? body.layers.slice(0, 24) : [];
  const title = String(body.title ?? "Untitled Design").slice(0, 60);
  const baseColor = /^#[0-9a-fA-F]{6}$/.test(String(body.baseColor ?? ""))
    ? String(body.baseColor)
    : "#101013";
  const artworkUrl = typeof body.artworkUrl === "string" ? body.artworkUrl.slice(0, 300) : null;
  const price = Math.max(0, Math.min(100000, Math.round(Number(body.price ?? 0))));

  try {
    if (body.id) {
      const rows = await db
        .select()
        .from(customDesigns)
        .where(eq(customDesigns.id, String(body.id)))
        .limit(1);
      const existing = rows[0];
      if (!existing) return NextResponse.json({ error: "Design not found" }, { status: 404 });
      if (existing.userId && existing.userId !== user?.id)
        return NextResponse.json({ error: "Not your design" }, { status: 403 });

      const [updated] = await db
        .update(customDesigns)
        .set({
          title,
          garment,
          side,
          layers,
          baseColor,
          artworkUrl,
          price,
          updatedAt: new Date(),
          status: body.submit ? "submitted" : existing.status,
        })
        .where(eq(customDesigns.id, existing.id))
        .returning();

      if (body.submit) {
        const { customPrintOrders } = await import("@/db/schema");
        await db.insert(customPrintOrders).values({
          userId: user?.id ?? null,
          designId: existing.id,
          garment,
          quantity: Math.max(1, Math.min(500, Math.round(Number(body.quantity ?? 1)))),
          instructions: String(body.instructions ?? "").slice(0, 600),
          printCharge: price,
          status: "submitted",
          progress: 10,
        });
      }
      return NextResponse.json({ ok: true, design: updated });
    }

    const [created] = await db
      .insert(customDesigns)
      .values({
        userId: user?.id ?? null,
        sessionId: user ? null : sid,
        title,
        garment,
        side,
        layers: layers as never,
        baseColor,
        artworkUrl,
        price,
        status: "draft",
      })
      .returning();

    return NextResponse.json({ ok: true, design: created });
  } catch (e) {
    console.error("design save error", e);
    return NextResponse.json({ error: "Could not save the design" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const { user, sid } = await ownerFilter();
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const rows = await db.select().from(customDesigns).where(eq(customDesigns.id, id)).limit(1);
  const d = rows[0];
  if (!d) return NextResponse.json({ ok: true });
  if (d.userId && d.userId !== user?.id)
    return NextResponse.json({ error: "Not your design" }, { status: 403 });
  if (!d.userId && d.sessionId !== sid)
    return NextResponse.json({ error: "Not your design" }, { status: 403 });

  await db.delete(customDesigns).where(eq(customDesigns.id, id));
  return NextResponse.json({ ok: true });
}
