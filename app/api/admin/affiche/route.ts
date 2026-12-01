import { readFile } from "node:fs/promises";
import path from "node:path";
import type { NextRequest } from "next/server";
import { currentAdmin } from "@/lib/server/auth/session";
import { httpError, safeRoute } from "@/lib/server/http-error";

/** Download of the rendered poster files (WhatsApp, stories, print). */
const FILES = {
  pdf: { file: "invitation.pdf", type: "application/pdf", name: "Affiche-impression.pdf" },
  feed: { file: "affiche-1080x1350.png", type: "image/png", name: "Affiche-WhatsApp-1080x1350.png" },
  story: { file: "affiche-1080x1920.png", type: "image/png", name: "Affiche-statut-1080x1920.png" },
  print: { file: "affiche-impression.png", type: "image/png", name: "Affiche-haute-definition.png" },
} as const;

export const GET = safeRoute(async (request: NextRequest) => {
  const admin = await currentAdmin();
  if (!admin) return httpError(request, 401, "Non autorisé");
  const key = request.nextUrl.searchParams.get("f") as keyof typeof FILES | null;
  const entry = key && Object.hasOwn(FILES, key) ? FILES[key] : null;
  if (!entry) return httpError(request, 404, "Not found");
  try {
    const data = await readFile(path.join(process.cwd(), "private", entry.file));
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": entry.type,
        "Content-Disposition": `attachment; filename="${entry.name}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return httpError(request, 404, "Fichier non généré : lancez `npm run poster:render`.");
  }
});
