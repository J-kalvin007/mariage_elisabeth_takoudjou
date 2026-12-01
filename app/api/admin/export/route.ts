import { currentAdmin } from "@/lib/server/auth/session";
import { listGuests } from "@/lib/server/admin-data";
import { audit } from "@/lib/server/audit";
import { formatDateTime } from "@/lib/format";
import { httpError, safeRoute } from "@/lib/server/http-error";

/** CSV cell: quoted, and neutralised against spreadsheet formula injection. */
function cell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

const STATUS = { attending: "Présent", declined: "Absent" } as const;

export const GET = safeRoute(async (request: Request) => {
  const admin = await currentAdmin();
  if (!admin) return httpError(request, 401, "Non autorisé");

  const guests = await listGuests("", "all", 10_000);
  const header = ["Email", "Nom", "Demande d'invitation", "Invitation envoyée", "Téléchargements", "Réponse", "Accompagnants", "Total personnes", "Date de réponse", "Places", "Message"];
  const rows = guests.map((g) => [
    g.email,
    g.displayName,
    g.requestedAt ? formatDateTime(g.requestedAt) : "",
    g.invitationSent ? "Oui" : "Non",
    g.downloads,
    g.status ? STATUS[g.status] : "Sans réponse",
    g.companions ?? "",
    g.status === "attending" ? 1 + (g.companions ?? 0) : "",
    g.respondedAt ? formatDateTime(g.respondedAt) : "",
    g.seats,
    g.message,
  ]);
  const csv = "﻿" + [header, ...rows].map((r) => r.map(cell).join(";")).join("\r\n");
  await audit(admin.id, "guests.export", undefined, { rows: rows.length });

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="invites-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
});
