/**
 * Runs before the application becomes interactive: captures what React error
 * boundaries cannot see (event handlers, async code, failed resources, CSP).
 * These are recorded silently; they never interrupt the visitor.
 */
import { reportClientError } from "@/lib/errors/report-client";

/** Browser noise that does not indicate a defect of the site. */
const IGNORED = /ResizeObserver loop|^Script error\.?$|NEXT_REDIRECT|NEXT_NOT_FOUND|extension:\/\//i;

try {
  window.addEventListener(
    "error",
    (event) => {
      const target = event.target;
      // Failed <img>, <script>, <link>: the event does not bubble (capture phase).
      if (target instanceof HTMLImageElement || target instanceof HTMLScriptElement || target instanceof HTMLLinkElement) {
        const url = target instanceof HTMLLinkElement ? target.href : target.src;
        if (url) reportClientError("resource", `${target.tagName.toLowerCase()} introuvable : ${new URL(url, location.href).pathname}`);
        return;
      }
      if (event.message && !IGNORED.test(`${event.message} ${event.filename}`)) {
        reportClientError("window", event.message, { stack: event.error?.stack });
      }
    },
    true,
  );

  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason as { message?: string; stack?: string } | undefined;
    const message = reason?.message ?? String(event.reason);
    if (!IGNORED.test(message)) reportClientError("promise", message, { stack: reason?.stack });
  });

  document.addEventListener("securitypolicyviolation", (event) => {
    if (!/extension/.test(event.blockedURI)) {
      reportClientError("csp", `${event.violatedDirective} bloque ${event.blockedURI || "contenu en ligne"}`);
    }
  });
} catch {
  /* capture is best-effort */
}
