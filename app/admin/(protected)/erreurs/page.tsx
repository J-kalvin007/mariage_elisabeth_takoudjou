import type { Metadata } from "next";
import { ActionForm } from "@/components/admin/action-form";
import { AdminTitle } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/format";
import { listErrors } from "@/lib/server/admin-data";
import { requireAdmin } from "@/lib/server/auth/session";
import { clearErrorsAction } from "../../actions";

export const metadata: Metadata = { title: "Erreurs" };

export default async function AdminErrorsPage() {
  await requireAdmin();
  const errors = await listErrors();
  return (
    <>
      <AdminTitle title="Erreurs captées">
        {errors.length > 0 && (
          <ActionForm action={clearErrorsAction} confirm="Vider le journal des erreurs ?">
            <button type="submit" className="btn btn-secondary">
              Vider le journal
            </button>
          </ActionForm>
        )}
      </AdminTitle>
      <p className="mb-5 text-sm text-pierre">
        Erreurs du serveur et des navigateurs, regroupées. Adresses email, jetons et paramètres sont masqués.
      </p>
      {errors.length === 0 ? (
        <p className="surface p-6 text-pierre">Aucune erreur enregistrée.</p>
      ) : (
        <ul className="space-y-3">
          {errors.map((e) => (
            <li key={e.id} className="surface p-5 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="surtitre">{e.source}</p>
                <p className="text-pierre">
                  {e.count} fois · dernière : {formatDateTime(e.lastSeenAt)}
                </p>
              </div>
              <p className="mt-2 break-words font-medium">{e.message}</p>
              <p className="mt-1 text-pierre">
                {e.path ?? "—"}
                {e.digest ? ` · référence ${e.digest}` : ""}
              </p>
              {e.stack && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-pierre">Détail technique</summary>
                  <pre className="mt-2 overflow-x-auto bg-ivoire p-3 text-xs" style={{ fontFamily: "inherit" }}>
                    {e.stack}
                  </pre>
                </details>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
