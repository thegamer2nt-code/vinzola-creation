import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { addresses } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "auth" }, { status: 401 });

  const b = await req.json();
  const required = ["fullName", "phone", "line1", "city", "state", "postalCode"];
  for (const k of required) {
    if (!String(b[k] ?? "").trim())
      return NextResponse.json({ error: `${k} is required` }, { status: 400 });
  }
  if (!/^\d{6}$/.test(String(b.postalCode).trim()))
    return NextResponse.json({ error: "PIN code must be 6 digits" }, { status: 400 });

  const existing = await db.select().from(addresses).where(eq(addresses.userId, user.id));
  const makeDefault = b.isDefault || existing.length === 0;

  if (makeDefault) {
    await db
      .update(addresses)
      .set({ isDefault: false })
      .where(eq(addresses.userId, user.id));
  }

  const [row] = await db
    .insert(addresses)
    .values({
      userId: user.id,
      label: String(b.label ?? "Home").slice(0, 20),
      fullName: String(b.fullName).slice(0, 80),
      phone: String(b.phone).slice(0, 20),
      line1: String(b.line1).slice(0, 140),
      line2: String(b.line2 ?? "").slice(0, 140),
      city: String(b.city).slice(0, 60),
      state: String(b.state).slice(0, 60),
      postalCode: String(b.postalCode).slice(0, 10),
      country: "India",
      isDefault: makeDefault,
    })
    .returning();

  return NextResponse.json({ ok: true, address: row });
}

export async function DELETE(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "auth" }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  await db
    .delete(addresses)
    .where(and(eq(addresses.id, id), eq(addresses.userId, user.id)));

  const remaining = await db.select().from(addresses).where(eq(addresses.userId, user.id));
  if (remaining.length && !remaining.some((a) => a.isDefault)) {
    await db
      .update(addresses)
      .set({ isDefault: true })
      .where(eq(addresses.id, remaining[0]!.id));
  }
  return NextResponse.json({ ok: true, addresses: remaining });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "auth" }, { status: 401 });
  const b = await req.json();
  const id = String(b.id ?? "");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  if (b.isDefault) {
    await db
      .update(addresses)
      .set({ isDefault: false })
      .where(eq(addresses.userId, user.id));
  }
  await db
    .update(addresses)
    .set({ isDefault: Boolean(b.isDefault) })
    .where(and(eq(addresses.id, id), eq(addresses.userId, user.id)));
  const rows = await db.select().from(addresses).where(eq(addresses.userId, user.id));
  return NextResponse.json({ ok: true, addresses: rows });
}
