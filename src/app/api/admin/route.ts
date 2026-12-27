import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  coupons,
  customDesigns,
  customPrintOrders,
  inventory,
  notifications,
  orders,
  productCategories,
  productImages,
  products,
  productVariants,
  users,
} from "@/db/schema";
import { apiAdmin } from "@/lib/auth";
import { slugify } from "@/lib/utils";

export const dynamic = "force-dynamic";

async function guard() {
  const admin = await apiAdmin();
  if (!admin) return null;
  return admin;
}

export async function POST(req: NextRequest) {
  const admin = await guard();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const entity = String(body.entity ?? "");

  try {
    /* ------------------------------ products ----------------------------- */
    if (entity === "product") {
      const p = body.data ?? {};
      const name = String(p.name ?? "").trim();
      if (!name) return NextResponse.json({ error: "Product name is required" }, { status: 400 });
      const price = Math.round(Number(p.price ?? 0));
      if (!Number.isFinite(price) || price < 0)
        return NextResponse.json({ error: "Enter a valid price" }, { status: 400 });

      const slugBase = slugify(p.slug || name);
      const slug = `${slugBase}-${Math.random().toString(36).slice(2, 6)}`;
      const sku = String(p.sku || `VC-${Date.now().toString(36).toUpperCase()}`).slice(0, 40);

      const [category] = p.categoryId
        ? await db
            .select({ id: productCategories.id })
            .from(productCategories)
            .where(eq(productCategories.id, String(p.categoryId)))
            .limit(1)
        : [];

      const [row] = await db
        .insert(products)
        .values({
          slug,
          name,
          categoryId: category?.id ?? null,
          collection: String(p.collection ?? "new"),
          subtitle: String(p.subtitle ?? "").slice(0, 80),
          description: String(p.description ?? "").slice(0, 4000),
          price,
          compareAtPrice: p.compareAtPrice ? Math.round(Number(p.compareAtPrice)) : null,
          discountPercent: Math.max(0, Math.min(100, Math.round(Number(p.discountPercent ?? 0)))),
          sku,
          fabric: String(p.fabric ?? "100% Cotton, 240 GSM").slice(0, 80),
          fit: String(p.fit ?? "Oversized").slice(0, 60),
          care: String(p.care ?? "Machine wash cold").slice(0, 160),
          isPublished: Boolean(p.isPublished ?? true),
          isFeatured: Boolean(p.isFeatured ?? false),
        })
        .returning();

      const imageUrls: string[] = Array.isArray(p.images)
        ? p.images.filter((u: unknown) => typeof u === "string").slice(0, 6)
        : [];
      if (imageUrls.length) {
        for (let i = 0; i < imageUrls.length; i++) {
          await db.insert(productImages).values({
            productId: row!.id,
            url: String(imageUrls[i]).slice(0, 300),
            alt: name,
            position: i,
            isPrimary: i === 0,
          });
        }
      }

      const sizes: string[] = Array.isArray(p.sizes) && p.sizes.length ? p.sizes : ["M"];
      const colors: { name: string; hex: string }[] =
        Array.isArray(p.colors) && p.colors.length
          ? p.colors
          : [{ name: "Matte Black", hex: "#0C0C0F" }];
      const stock = Math.max(0, Math.round(Number(p.stock ?? 12)));

      for (const c of colors) {
        for (const s of sizes) {
          const vid = `${sku}-${s}-${String(c.name).slice(0, 3).toUpperCase()}`;
          await db.insert(productVariants).values({
            productId: row!.id,
            size: String(s).slice(0, 8),
            color: String(c.name).slice(0, 40),
            colorHex: String(c.hex ?? "#0C0C0F").slice(0, 12),
            stock,
            sku: vid,
          });
        }
      }
      return NextResponse.json({ ok: true, id: row!.id });
    }

    /* ------------------------------ coupons ------------------------------ */
    if (entity === "coupon") {
      const code = String(body.data?.code ?? "").trim().toUpperCase();
      if (!/^[A-Z0-9_-]{3,24}$/.test(code))
        return NextResponse.json({ error: "Code must be 3–24 letters/numbers" }, { status: 400 });
      await db.insert(coupons).values({
        code,
        description: String(body.data?.description ?? "").slice(0, 140),
        type: body.data?.type === "flat" ? "flat" : "percent",
        value: Math.max(0, Math.round(Number(body.data?.value ?? 0))),
        minOrder: Math.max(0, Math.round(Number(body.data?.minOrder ?? 0))),
        maxDiscount: body.data?.maxDiscount ? Math.round(Number(body.data.maxDiscount)) : null,
        maxUses: Math.max(0, Math.round(Number(body.data?.maxUses ?? 0))),
        isActive: body.data?.isActive !== false,
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown entity" }, { status: 400 });
  } catch (e) {
    console.error("admin post error", e);
    return NextResponse.json({ error: "Could not complete the action" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await guard();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const entity = String(body.entity ?? "");
  const id = String(body.id ?? "");

  try {
    if (entity === "product") {
      const patch: Record<string, unknown> = { updatedAt: new Date() };
      if (body.data.name) patch.name = String(body.data.name).slice(0, 120);
      if (body.data.price !== undefined) patch.price = Math.round(Number(body.data.price));
      if (body.data.compareAtPrice !== undefined)
        patch.compareAtPrice = body.data.compareAtPrice
          ? Math.round(Number(body.data.compareAtPrice))
          : null;
      if (body.data.discountPercent !== undefined)
        patch.discountPercent = Math.max(0, Math.min(100, Number(body.data.discountPercent)));
      if (body.data.subtitle !== undefined) patch.subtitle = String(body.data.subtitle).slice(0, 80);
      if (body.data.description !== undefined)
        patch.description = String(body.data.description).slice(0, 4000);
      if (body.data.collection !== undefined) patch.collection = String(body.data.collection);
      if (body.data.isPublished !== undefined) patch.isPublished = Boolean(body.data.isPublished);
      if (body.data.isFeatured !== undefined) patch.isFeatured = Boolean(body.data.isFeatured);

      await db.update(products).set(patch).where(eq(products.id, id));

      if (Array.isArray(body.data.images)) {
        await db.delete(productImages).where(eq(productImages.productId, id));
        const imgs = body.data.images.filter((u: unknown) => typeof u === "string").slice(0, 6);
        for (let i = 0; i < imgs.length; i++) {
          await db.insert(productImages).values({
            productId: id,
            url: String(imgs[i]).slice(0, 300),
            alt: String(body.data.name ?? "product"),
            position: i,
            isPrimary: i === 0,
          });
        }
      }

      if (Array.isArray(body.data.variants)) {
        for (const v of body.data.variants) {
          if (!v.id) continue;
          await db
            .update(productVariants)
            .set({ stock: Math.max(0, Math.round(Number(v.stock ?? 0))) })
            .where(eq(productVariants.id, String(v.id)));
          await db.insert(inventory).values({
            variantId: String(v.id),
            change: Math.round(Number(v.delta ?? 0)),
            reason: "admin update",
            actorId: admin.id,
          });
        }
      }
      return NextResponse.json({ ok: true });
    }

    if (entity === "order") {
      const patch: Record<string, unknown> = { updatedAt: new Date() };
      if (body.status) patch.status = String(body.status);
      if (body.trackingNumber !== undefined) patch.trackingNumber = String(body.trackingNumber) || null;
      if (body.carrier !== undefined) patch.carrier = String(body.carrier) || "";
      if (body.notes !== undefined) patch.notes = String(body.notes).slice(0, 500);

      const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
      if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

      await db.update(orders).set(patch).where(eq(orders.id, id));

      if (order.userId && body.status) {
        await db.insert(notifications).values({
          userId: order.userId,
          title: `Order ${order.orderNumber} — ${body.status}`,
          body:
            body.status === "Delivered"
              ? "Your order has been delivered. We hope you love it."
              : `Status updated to ${body.status}.`,
          type: "order",
          href: `/orders/${order.id}`,
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (entity === "print") {
      const patch: Record<string, unknown> = { updatedAt: new Date() };
      if (body.status) patch.status = String(body.status);
      if (body.progress !== undefined)
        patch.progress = Math.max(0, Math.min(100, Math.round(Number(body.progress))));
      await db.update(customPrintOrders).set(patch).where(eq(customPrintOrders.id, id));

      if (body.designId && body.status) {
        await db
          .update(customDesigns)
          .set({ status: body.status === "approved" ? "approved" : body.status === "rejected" ? "rejected" : "submitted" })
          .where(eq(customDesigns.id, String(body.designId)));
      }
      return NextResponse.json({ ok: true });
    }

    if (entity === "inventory") {
      const delta = Math.round(Number(body.delta ?? 0));
      const [v] = await db.select().from(productVariants).where(eq(productVariants.id, id)).limit(1);
      if (!v) return NextResponse.json({ error: "Variant not found" }, { status: 404 });
      const next = Math.max(0, v.stock + delta);
      await db.update(productVariants).set({ stock: next }).where(eq(productVariants.id, id));
      await db.insert(inventory).values({
        variantId: id,
        change: next - v.stock,
        reason: String(body.reason ?? "admin adjustment").slice(0, 80),
        actorId: admin.id,
      });
      return NextResponse.json({ ok: true, stock: next });
    }

    if (entity === "coupon") {
      const patch: Record<string, unknown> = {};
      if (body.data?.isActive !== undefined) patch.isActive = Boolean(body.data.isActive);
      if (body.data?.value !== undefined) patch.value = Math.max(0, Number(body.data.value));
      if (body.data?.minOrder !== undefined) patch.minOrder = Math.max(0, Number(body.data.minOrder));
      if (body.data?.maxUses !== undefined) patch.maxUses = Math.max(0, Number(body.data.maxUses));
      if (body.data?.description !== undefined)
        patch.description = String(body.data.description).slice(0, 140);
      await db.update(coupons).set(patch).where(eq(coupons.code, String(body.code ?? id)));
      return NextResponse.json({ ok: true });
    }

    if (entity === "customer") {
      await db
        .update(users)
        .set({ isActive: Boolean(body.data?.isActive), updatedAt: new Date() })
        .where(eq(users.id, id));
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown entity" }, { status: 400 });
  } catch (e) {
    console.error("admin patch error", e);
    return NextResponse.json({ error: "Could not complete the action" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await guard();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const entity = req.nextUrl.searchParams.get("entity");
  const id = req.nextUrl.searchParams.get("id");
  if (!entity || !id) return NextResponse.json({ error: "Missing parameters" }, { status: 400 });

  try {
    if (entity === "product") {
      await db.delete(products).where(eq(products.id, id));
      return NextResponse.json({ ok: true });
    }
    if (entity === "coupon") {
      await db.delete(coupons).where(eq(coupons.id, id));
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Unknown entity" }, { status: 400 });
  } catch (e) {
    console.error("admin delete error", e);
    return NextResponse.json({ error: "Could not delete" }, { status: 500 });
  }
}
