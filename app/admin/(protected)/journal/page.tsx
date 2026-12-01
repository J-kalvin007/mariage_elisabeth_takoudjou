import type { Metadata } from "next";
import { AdminTitle } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/format";
import { listAudit } from "@/lib/server/admin-data";
import { requireAdmin } from "@/lib/server/auth/session";

export const metadata: Metadata = { title: "Journal" };

export default async function AuditPage() {
  await requireAdmin();
  const entries = await listAudit();
  return (
    <>
      <AdminTitle title="Journal des opérations" />
      <div className="surface overflow-x-auto">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <thead className="border-b border-ligne text-pierre">
            <tr>
              {["Date", "Opération", "Cible", "Compte"].map((h) => (
                <th key={h} scope="col" className="px-4 py-3 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ligne">
            {entries.map((e) => (
              <tr key={e.id}>
                <td className="whitespace-nowrap px-4 py-2.5 text-pierre">{formatDateTime(e.createdAt)}</td>
                <td className="px-4 py-2.5">{e.action}</td>
                <td className="max-w-60 truncate px-4 py-2.5 text-pierre">{e.target ?? "—"}</td>
                <td className="px-4 py-2.5 text-pierre">{e.admin ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="field-hint mt-3">200 dernières opérations.</p>
    </>
  );
}
