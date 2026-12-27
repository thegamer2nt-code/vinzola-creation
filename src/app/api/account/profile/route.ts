import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { addresses, users } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "auth" }, { status: 401 });

  const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
  const addrs = await db.select().from(addresses).where(eq(addresses.userId, user.id));
  const def = addrs.find((a) => a.isDefault) ?? addrs[0] ?? null;

  return NextResponse.json({
    id: row?.id,
    name: row?.name,
    email: row?.email,
    phone: row?.phone,
    role: row?.role,
    address: def
      ? {
          fullName: def.fullName,
          phone: def.phone,
          line1: def.line1,
          line2: def.line2,
          city: def.city,
          state: def.state,
          postalCode: def.postalCode,
          country: def.country,
        }
      : null,
    addresses: addrs,
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "auth" }, { status: 401 });
  const body = await req.json();
  const patch: Record<string, string | null> = {};
  if (typeof body.name === "string") patch.name = body.name.slice(0, 60);
  if (typeof body.phone === "string") patch.phone = body.phone.slice(0, 20);
  if (Object.keys(patch).length) {
    await db
      .update(users)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(users.id, user.id));
  }
  return NextResponse.json({ ok: true });
}

import type { NextRequest } from "next/server";
