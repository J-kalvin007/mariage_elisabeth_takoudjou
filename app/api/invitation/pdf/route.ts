import type { NextRequest } from "next/server";
import { verifySignedToken } from "@/lib/server/crypto";
import { INVITATION_PDF_NAME, readInvitationPdf } from "@/lib/server/email/outbox";
import { currentGuest } from "@/lib/server/guest-session";
import { recordDownload } from "@/lib/server/guests";
import { httpError, safeRoute } from "@/lib/server/http-error";
import { rateLimit } from "@/lib/server/rate-limit";
import { clientIp } from "@/lib/server/request";

/**
 * Controlled PDF download: requires either the short-lived signed token issued
 * after a request, or a personal-link session. Counted, never treated as RSVP.
 */
export const GET = safeRoute(async (request: NextRequest) => {
  const token = request.nextUrl.searchParams.get("t");
  let guestId: string | null = null;
  if (token) {
    const data = verifySignedToken(token);
    if (data?.startsWith("download:")) guestId = data.slice("download:".length);
  }
  guestId ??= (await currentGuest())?.id ?? null;
  if (!guestId) {
    return Response.redirect(new URL("/invitation", request.url), 303);
  }

  const limit = await rateLimit("pdf", await clientIp(), 40, 60 * 60);
  if (!limit.allowed) return httpError(request, 429, "Trop de téléchargements, réessayez plus tard.");

  const pdf = await readInvitationPdf();
  if (!pdf) return httpError(request, 503, "L’invitation PDF n’est pas encore disponible.");

  try {
    await recordDownload(guestId);
  } catch {
    // Guest deleted since the token was issued: serve without counting.
  }
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${INVITATION_PDF_NAME}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
});
