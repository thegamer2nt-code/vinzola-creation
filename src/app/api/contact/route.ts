import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { isValidEmail } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") ?? "";
    const body = contentType.includes("json")
      ? await req.json()
      : Object.fromEntries((await req.formData()).entries());

    const name = String(body.name ?? "").trim().slice(0, 60);
    const email = String(body.email ?? "").trim().slice(0, 120);
    const subject = String(body.subject ?? "").trim().slice(0, 140);
    const message = String(body.message ?? "").trim().slice(0, 2000);
    const phone = String(body.phone ?? "").trim().slice(0, 20);

    if (name.length < 2) return NextResponse.json({ error: "Enter your name" }, { status: 400 });
    if (!isValidEmail(email))
      return NextResponse.json({ error: "Enter a valid email" }, { status: 400 });
    if (message.length < 10)
      return NextResponse.json({ error: "Tell us a little more (10+ characters)" }, { status: 400 });

    await db.insert(contactMessages).values({ name, email, subject, message, phone });

    // optional outbound email when a transactional provider is configured
    if (process.env.RESEND_API_KEY) {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          from: "VINZOLA CREATION <studio@vinzolacreation.com>",
          to: ["studio@vinzolacreation.com"],
          reply_to: email,
          subject: `Website enquiry — ${subject || "Contact"}`,
          text: `${name} <${email}> ${phone ? `(${phone})` : ""}\n\n${message}`,
        }),
      }).catch(() => undefined);
    }

    return NextResponse.json({
      ok: true,
      message: "Message received — the studio replies within one working day.",
    });
  } catch (e) {
    console.error("contact error", e);
    return NextResponse.json({ error: "Could not send your message" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const { count } = { count: 0 };
    const rows = await db.select({ id: contactMessages.id }).from(contactMessages);
    return NextResponse.json({ count: rows.length || count });
  } catch {
    return NextResponse.json({ count: 0 });
  }
}
