import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { newsletter } from "@/db/schema";
import { isValidEmail } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const contentType = req.headers.get("content-type") ?? "";
  let email = "";
  let source = "footer";

  if (contentType.includes("application/json")) {
    const body = await req.json().catch(() => ({}));
    email = String(body.email ?? "");
    source = String(body.source ?? "footer");
  } else {
    const form = await req.formData().catch(() => null);
    email = String(form?.get("email") ?? "");
    source = String(form?.get("source") ?? "footer");
  }

  const isForm = !contentType.includes("application/json");
  const fail = (message: string) =>
    isForm
      ? NextResponse.redirect(new URL(`/?newsletter=${encodeURIComponent(message)}`, req.url), 303)
      : NextResponse.json({ message }, { status: 400 });

  if (!isValidEmail(email)) return fail("Enter a valid email address");

  try {
    await db
      .insert(newsletter)
      .values({ email: email.trim().toLowerCase(), source })
      .onConflictDoNothing({ target: newsletter.email });
    return isForm
      ? NextResponse.redirect(new URL("/?newsletter=welcome", req.url), 303)
      : NextResponse.json({ message: "You're on the list" });
  } catch {
    return fail("Could not subscribe right now");
  }
}

export async function GET() {
  try {
    const rows = await db.select({ email: newsletter.email }).from(newsletter);
    return NextResponse.json({ count: rows.length });
  } catch {
    return NextResponse.json({ count: 0 });
  }
}
