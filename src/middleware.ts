import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, SESSION_COOKIE_OPTIONS, signSession, verifySession } from "@/lib/session";

// First line of defence for the admin area: no valid session token, no admin
// page. Each page and action still checks the database (requireAdmin), which
// also catches deactivated accounts and signed-out sessions.
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) {
    return NextResponse.next();
  }
  const claims = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (claims) {
    const res = NextResponse.next();
    // Opening or reloading a page counts as activity. AdminSession covers the rest.
    if (req.method === "GET" && req.headers.get("sec-fetch-dest") === "document") {
      res.cookies.set(SESSION_COOKIE, await signSession(claims), SESSION_COOKIE_OPTIONS);
    }
    return res;
  }

  if (pathname.startsWith("/admin/files/") || pathname === "/admin/session") {
    return new NextResponse("Unauthorized", { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/admin/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
