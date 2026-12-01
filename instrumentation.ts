import type { Instrumentation } from "next";

/**
 * Every server error (page rendering, server actions, route handlers, proxy)
 * reaches this hook, with the same `digest` as the one shown to the visitor.
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const e = error as { message?: string; stack?: string; digest?: string; cause?: { message?: string } };
    // Framework control flow (redirect, notFound, prerender bail-outs) is not an error.
    if (e.digest?.startsWith("NEXT_")) return;
    const cause = e.cause?.message ? ` — cause : ${e.cause.message}` : "";
    const { recordError } = await import("@/lib/server/error-log");
    await recordError({
      source: `serveur:${context.routeType}`,
      message: `${e.message ?? String(error)}${cause}`,
      path: request.path,
      digest: e.digest,
      stack: e.stack,
    });
  } catch {
    /* capture must never break the request */
  }
};
