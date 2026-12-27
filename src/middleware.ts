import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_ADMIN, verifySigned } from "@/lib/auth-core";

/**
 * Hard gate for the admin panel. The cookie is HMAC signed and carries the
 * role claim; the admin layout then re-validates against the database so a
 * demoted or deleted admin cannot stay in.
 */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/admin/login" || pathname === "/admin/logout") {
    return NextResponse.next();
  }

  const value = await verifySigned(req.cookies.get(SESSION_COOKIE_ADMIN)?.value);
  if (!value || !value.endsWith(":admin")) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
