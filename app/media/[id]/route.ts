import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/server/db";
import { httpError, safeRoute } from "@/lib/server/http-error";

/** Serves photos uploaded from the administration (immutable: a new upload gets a new id). */
export const GET = safeRoute(async (request: Request, context: RouteContext<"/media/[id]">) => {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return httpError(request, 404, "Not found");
  const row = await db().query.media.findFirst({ where: eq(schema.media.id, id) });
  if (!row) return httpError(request, 404, "Not found");
  return new Response(new Uint8Array(row.data), {
    headers: {
      "Content-Type": row.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
