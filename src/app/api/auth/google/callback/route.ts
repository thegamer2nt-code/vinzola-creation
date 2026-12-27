import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, users } from "@/db/schema";
import { createSession } from "@/lib/auth";
import { attachCartToUser } from "@/lib/cart";

export const dynamic = "force-dynamic";

async function exchangeCode(code: string, redirectUri: string) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`token exchange failed: ${res.status}`);
  return res.json() as Promise<{ id_token?: string; access_token?: string }>;
}

function decodeIdToken(idToken: string) {
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("malformed id_token");
  const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
  if (payload.aud !== process.env.GOOGLE_CLIENT_ID)
    throw new Error("token audience mismatch");
  if (payload.iss !== "https://accounts.google.com" && payload.iss !== "accounts.google.com")
    throw new Error("token issuer mismatch");
  if (payload.email_verified !== true && payload.email_verified !== "true")
    throw new Error("email not verified by google");
  return payload as { sub: string; email: string; name?: string; picture?: string };
}

export async function GET(req: NextRequest) {
  try {
    const code = req.nextUrl.searchParams.get("code");
    const state = req.nextUrl.searchParams.get("state");
    const err = req.nextUrl.searchParams.get("error");
    const origin = req.nextUrl.origin;

    if (err || !code) {
      return NextResponse.redirect(new URL("/login?error=google", origin), 303);
    }

    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokens = await exchangeCode(code, redirectUri);
    if (!tokens.id_token) throw new Error("no id_token returned");
    const profile = decodeIdToken(tokens.id_token);

    const existing = await db
      .select()
      .from(users)
      .where(eq(users.email, profile.email.toLowerCase()))
      .limit(1);

    let user = existing[0];
    if (!user) {
      const [created] = await db
        .insert(users)
        .values({
          email: profile.email.toLowerCase(),
          name: profile.name ?? profile.email.split("@")[0],
          googleId: profile.sub,
          role: "customer",
          emailVerified: true,
          passwordHash: null,
        })
        .returning();
      user = created!;
      await db.insert(profiles).values({ userId: user.id, avatarUrl: profile.picture ?? null });
    } else if (!user.googleId) {
      await db
        .update(users)
        .set({ googleId: profile.sub, emailVerified: true, updatedAt: new Date() })
        .where(eq(users.id, user.id));
    }

    if (!user.isActive) {
      return NextResponse.redirect(new URL("/login?error=disabled", origin), 303);
    }

    await createSession(
      { id: user.id, email: user.email, name: user.name, role: user.role as "customer" | "admin", phone: user.phone },
      user.role === "admin"
    );
    await attachCartToUser(user.id);

    let next = "/account";
    if (state) {
      try {
        const parsed = JSON.parse(Buffer.from(state, "base64url").toString("utf8"));
        if (typeof parsed.next === "string" && parsed.next.startsWith("/")) next = parsed.next;
      } catch {
        /* ignore malformed state */
      }
    }
    if (next.startsWith("/admin") && user.role !== "admin") next = "/account";

    return NextResponse.redirect(new URL(next, origin), 303);
  } catch (e) {
    console.error("google callback error", e);
    return NextResponse.redirect(new URL("/login?error=google", req.nextUrl.origin), 303);
  }
}
