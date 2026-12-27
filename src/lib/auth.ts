import { cookies } from "next/headers";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { and, eq, gt } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { adminUsers, sessions, users } from "@/db/schema";
import { SESSION_COOKIE, SESSION_COOKIE_ADMIN, signValue, verifySigned } from "./auth-core";

const DAY = 60 * 60 * 24;

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string | null | undefined) {
  if (!stored) return false;
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const a = scryptSync(password, salt, 64);
  const b = Buffer.from(hash, "hex");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: "customer" | "admin";
  phone: string | null;
};

function cookieName(isAdmin: boolean) {
  return isAdmin ? SESSION_COOKIE_ADMIN : SESSION_COOKIE;
}

export async function createSession(user: SessionUser, isAdmin = false) {
  const id = randomBytes(24).toString("hex");
  const role = isAdmin || user.role === "admin" ? "admin" : "customer";
  await db.insert(sessions).values({
    id,
    userId: user.id,
    role,
    expiresAt: new Date(Date.now() + DAY * 30 * 1000),
  });
  const store = await cookies();
  store.set(cookieName(role === "admin"), await signValue(`${id}:${role}`), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DAY * 30,
  });
}

async function readSession(isAdmin: boolean): Promise<SessionUser | null> {
  const store = await cookies();
  const raw = store.get(cookieName(isAdmin))?.value;
  const value = await verifySigned(raw);
  if (!value) return null;
  const [sessionId, role] = value.split(":");
  if (!sessionId) return null;
  if (isAdmin && role !== "admin") return null;

  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      phone: users.phone,
      role: users.role,
      isActive: users.isActive,
      sessionId: sessions.id,
      expiresAt: sessions.expiresAt,
      sessionRole: sessions.role,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.id, sessionId), gt(sessions.expiresAt, new Date())))
    .limit(1);

  const row = rows[0];
  if (!row || !row.isActive) return null;
  if (isAdmin && (row.sessionRole !== "admin" || row.role !== "admin")) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    phone: row.phone,
    role: (isAdmin ? "admin" : row.role === "admin" ? "admin" : "customer") as SessionUser["role"],
  };
}

export async function getSessionUser() {
  return readSession(false);
}

export async function getAdminUser() {
  return readSession(true);
}

export async function destroySession() {
  const store = await cookies();
  for (const name of [SESSION_COOKIE, SESSION_COOKIE_ADMIN]) {
    const raw = store.get(name)?.value;
    const value = await verifySigned(raw);
    if (value) {
      const [sessionId] = value.split(":");
      if (sessionId) await db.delete(sessions).where(eq(sessions.id, sessionId));
    }
    store.delete(name);
  }
}

/** Server component guard — redirects to login when unauthenticated. */
export async function requireUser(redirectTo = "/login"): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(redirectTo);
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await getAdminUser();
  if (!user) redirect("/admin/login");
  const admins = await db
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .where(eq(adminUsers.userId, user.id))
    .limit(1);
  if (!admins[0]) redirect("/admin/login");
  return user;
}

/** Route-handler guard — returns null instead of redirecting. */
export async function apiUser() {
  return getSessionUser();
}

export async function apiAdmin() {
  const user = await getAdminUser();
  if (!user) return null;
  const admins = await db
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .where(eq(adminUsers.userId, user.id))
    .limit(1);
  return admins[0] ? user : null;
}

export function signServerSecret(payload: string) {
  return `${payload}.${createHmac("sha256", process.env.SESSION_SECRET || "dev")
    .update(payload)
    .digest("base64url")}`;
}
