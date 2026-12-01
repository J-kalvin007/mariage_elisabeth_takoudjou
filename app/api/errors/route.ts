import { z } from "zod";
import { recordError } from "@/lib/server/error-log";
import { rateLimit } from "@/lib/server/rate-limit";
import { clientIp } from "@/lib/server/request";

const schema = z.object({
  source: z.enum(["boundary", "window", "promise", "resource", "csp"]),
  message: z.string().min(1).max(500),
  stack: z.string().max(1500).optional(),
  digest: z.string().max(80).optional(),
  path: z.string().startsWith("/").max(200),
});

/**
 * Receives browser errors. Same origin only, small bodies, rate limited.
 * Always answers 204: it must give nothing away and never fail loudly.
 */
export async function POST(request: Request) {
  const done = new Response(null, { status: 204 });
  try {
    const origin = request.headers.get("origin");
    if (!origin || new URL(origin).host !== request.headers.get("host")) return new Response(null, { status: 403 });
    const raw = await request.text();
    if (raw.length > 4096) return done;
    const parsed = schema.safeParse(JSON.parse(raw));
    if (!parsed.success) return done;
    const limit = await rateLimit("client-errors", await clientIp(), 40, 60 * 60);
    if (!limit.allowed) return done;
    await recordError({ ...parsed.data, source: `navigateur:${parsed.data.source}` });
  } catch {
    /* malformed body or database down */
  }
  return done;
}
