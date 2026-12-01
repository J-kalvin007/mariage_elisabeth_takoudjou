import "server-only";
import { unstable_rethrow } from "next/navigation";
import { recordError } from "./error-log";

/**
 * Error answer of a route handler: people navigating with a browser get the
 * designed error screen, programs get the plain HTTP status.
 */
export function httpError(request: Request, status: 401 | 403 | 404 | 429 | 500 | 503, message: string): Response {
  if (request.headers.get("accept")?.includes("text/html")) {
    return Response.redirect(new URL(`/erreur?code=${status}`, request.url), 303);
  }
  return new Response(message, { status, headers: { "Cache-Control": "no-store" } });
}

/** Wraps a route handler so an unexpected failure is recorded and presented properly. */
export function safeRoute<R extends Request, C>(handler: (request: R, context: C) => Promise<Response>) {
  return async (request: R, context: C): Promise<Response> => {
    try {
      return await handler(request, context);
    } catch (error) {
      unstable_rethrow(error); // redirect, notFound, prerender bail-outs
      const e = error as { message?: string; stack?: string; cause?: { message?: string } };
      await recordError({
        source: "serveur:api",
        message: `${e.message ?? String(error)}${e.cause?.message ? ` — cause : ${e.cause.message}` : ""}`,
        path: new URL(request.url).pathname,
        stack: e.stack,
      });
      return httpError(request, 500, "Erreur interne.");
    }
  };
}
