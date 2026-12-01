/**
 * Removes anything personal or secret from an error before it is stored.
 * Order matters: connection strings and SQL parameters first.
 */
export function sanitize(value: string, max = 500): string {
  return (
    value
      // postgres://user:password@host
      .replace(/\b(postgres(?:ql)?|smtps?|https?):\/\/[^\s/@]+:[^\s/@]+@/gi, "$1://[secret]@")
      // Drizzle appends the bound parameters of failed queries.
      .replace(/\bparams:[^\n]*/gi, "params: [masqués]")
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email]")
      .replace(/\/r\/[A-Za-z0-9_-]{10,}/g, "/r/[jeton]")
      // Signed tokens, session tokens, API keys: long opaque strings.
      .replace(/\b[A-Za-z0-9_-]{32,}(?:\.[A-Za-z0-9_-]{16,})?/g, "[jeton]")
      .slice(0, max)
  );
}

/** Path without query string (it may carry tokens or search terms). */
export function sanitizePath(path: string): string {
  return sanitize(path.split(/[?#]/)[0], 200);
}
