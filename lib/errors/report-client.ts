/**
 * Browser-side reporting. Never throws, never blocks, deduplicated and capped
 * so a loop of errors cannot flood the server.
 */
export type ClientErrorSource = "boundary" | "window" | "promise" | "resource" | "csp";

const MAX_PER_PAGE_LOAD = 10;
const sent = new Set<string>();

export function reportClientError(source: ClientErrorSource, message: string, extra: { stack?: string; digest?: string } = {}) {
  try {
    const key = `${source}:${message}`;
    if (!message || sent.has(key) || sent.size >= MAX_PER_PAGE_LOAD) return;
    sent.add(key);
    const body = JSON.stringify({
      source,
      message: message.slice(0, 500),
      stack: extra.stack?.slice(0, 1500),
      digest: extra.digest?.slice(0, 80),
      path: window.location.pathname.slice(0, 200),
    });
    void fetch("/api/errors", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
  } catch {
    /* reporting must never create a new error */
  }
}
