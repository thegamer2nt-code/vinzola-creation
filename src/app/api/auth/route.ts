import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, users } from "@/db/schema";
import { createSession, destroySession, hashPassword, verifyPassword } from "@/lib/auth";
import { isValidEmail, slugify } from "@/lib/utils";
import { attachCartToUser } from "@/lib/cart";

export const dynamic = "force-dynamic";

const SAFE = { httpOnly: true, sameSite: "lax" as const, path: "/" };

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = String(body.action ?? "");

    if (action === "logout") {
      await destroySession();
      return NextResponse.json({ ok: true, redirect: "/" });
    }

    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
    }

    if (action === "register") {
      const name = String(body.name ?? "").trim().slice(0, 60);
      if (name.length < 2) return NextResponse.json({ error: "Enter your name" }, { status: 400 });
      if (password.length < 8)
        return NextResponse.json(
          { error: "Password must be at least 8 characters" },
          { status: 400 }
        );

      const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
      if (existing[0])
        return NextResponse.json(
          { error: "An account with that email already exists" },
          { status: 409 }
        );

      const [user] = await db
        .insert(users)
        .values({
          email,
          name,
          passwordHash: hashPassword(password),
          phone: String(body.phone ?? "").trim() || null,
          role: "customer",
          emailVerified: false,
        })
        .returning();

      await db.insert(profiles).values({ userId: user!.id });
      await createSession(
        { id: user!.id, email: user!.email, name: user!.name, role: "customer", phone: user!.phone },
        false
      );
      await attachCartToUser(user!.id);
      return NextResponse.json({ ok: true, redirect: "/account" });
    }

    if (action === "login") {
      if (password.length < 1)
        return NextResponse.json({ error: "Enter your password" }, { status: 400 });
      const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
      const user = rows[0];
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return NextResponse.json(
          { error: "Email or password is incorrect" },
          { status: 401 }
        );
      }
      if (!user.isActive)
        return NextResponse.json({ error: "This account has been disabled" }, { status: 403 });

      const isAdmin = user.role === "admin";
      await createSession(
        { id: user.id, email: user.email, name: user.name, role: user.role as "customer" | "admin", phone: user.phone },
        isAdmin
      );
      await attachCartToUser(user.id);
      return NextResponse.json({
        ok: true,
        redirect: isAdmin ? "/admin" : "/account",
      });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (e) {
    console.error("auth error", e);
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
