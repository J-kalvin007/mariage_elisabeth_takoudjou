import { NextResponse, type NextRequest } from "next/server";
import { guestFromToken, setGuestCookie } from "@/lib/server/guest-session";
import { safeRoute } from "@/lib/server/http-error";

/**
 * Personal link received by email: exchanges the token for an HttpOnly cookie
 * and redirects to /presence, so the token leaves the address bar. Opening the
 * link records nothing: an answer always requires an explicit form submission
 * (mail scanners that follow links cannot confirm anything).
 */
export const GET = safeRoute(async (request: NextRequest, context: RouteContext<"/r/[token]">) => {
  const { token } = await context.params;
  const guest = await guestFromToken(token, true);
  const target = new URL(guest ? "/presence" : "/presence?lien=invalide", request.url);
  if (guest) await setGuestCookie(token);
  const response = NextResponse.redirect(target, 303);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Robots-Tag", "noindex");
  return response;
});
