import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE } from "@/lib/cookies";

/**
 * Optimistic redirect only: without a session cookie there is no point in
 * rendering the admin. Real authorisation is enforced by requireAdmin() in
 * every admin page, action and route handler.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname !== "/admin/login" && !request.cookies.has(ADMIN_COOKIE)) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
