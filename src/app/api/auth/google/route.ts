import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Starts the real Google OAuth 2.0 authorization-code flow.
 * Configured with GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET server-side — the
 * browser only ever sees the public client id inside the redirect URL.
 */
export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.json(
      {
        error:
          "Google sign-in is not configured on this deployment. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable it.",
      },
      { status: 501 }
    );
  }

  const origin = req.nextUrl.origin;
  const redirectUri = `${origin}/api/auth/google/callback`;
  const next = req.nextUrl.searchParams.get("next") || "/account";
  const state = Buffer.from(JSON.stringify({ next, t: Date.now() })).toString("base64url");

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    prompt: "select_account",
    state,
  });

  return NextResponse.json({
    url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
  });
}
