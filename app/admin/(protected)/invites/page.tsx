import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/admin/action-form";
import { AdminTitle, Field, Panel } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/format";
import { GUEST_FILTERS, listGuests, type GuestFilter } from "@/lib/server/admin-data";
import { requireAdmin } from "@/lib/server/auth/session";
import { getEventSettings } from "@/lib/server/content";
import { addGuestAction } from "../../actions";

export const metadata: Metadata = { title: "Invités" };

export default async function GuestsPage({ searchParams }: PageProps<"/admin/invites">) {
  await requireAdmin();
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.slice(0, 100) : "";
  const filter = (GUEST_FILTERS.find((f) => f.value === params.statut)?.value ?? "all") as GuestFilter;
  const [guests, settings] = await Promise.all([listGuests(query, filter), getEventSettings()]);

  return (
    <>
      <AdminTitle title="Invités">
        <a href="/api/admin/export" className="btn btn-secondary">
          Exporter en CSV
        </a>
      </AdminTitle>

      <form className="mb-5 flex flex-col gap-3 sm:flex-row" action="/admin/invites">
        <input className="field sm:max-w-xs" type="search" name="q" defaultValue={query} placeholder="Rechercher un email ou un nom" aria-label="Rechercher" />
        <select className="field sm:max-w-60" name="statut" defaultValue={filter} aria-label="Filtrer par statut">
          {GUEST_FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
        <button className="btn btn-primary" type="submit">
          Filtrer
        </button>
      </form>

      <p className="mb-3 text-sm text-pierre">{guests.length} résultat(s)</p>
      <div className="surface overflow-x-auto">
        <table className="w-full min-w-[46rem] text-left text-sm">
          <thead className="border-b border-ligne text-pierre">
            <tr>
              {["Invité", "Invitation", "Téléch.", "Réponse", "Le", "Places"].map((h) => (
                <th key={h} scope="col" className="px-4 py-3 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ligne">
            {guests.map((g) => (
              <tr key={g.id}>
                <td className="px-4 py-3">
                  <Link href={`/admin/invites/${g.id}`} className="link font-medium">
                    {g.email}
                  </Link>
                  {g.displayName && <span className="block text-pierre">{g.displayName}</span>}
                </td>
                <td className="px-4 py-3">
                  {g.invitationSent ? "Envoyée" : "Non envoyée"}
                  {g.lastEmailFailed && <span className="block text-erreur">Dernier envoi en échec</span>}
                </td>
                <td className="px-4 py-3 tabular-nums">{g.downloads}</td>
                <td className="px-4 py-3">
                  {g.status === "attending" && <span className="text-succes">Présent · {1 + (g.companions ?? 0)} pers.</span>}
                  {g.status === "declined" && <span className="text-erreur">Absent</span>}
                  {!g.status && <span className="text-pierre">—</span>}
                </td>
                <td className="px-4 py-3 text-pierre">{formatDateTime(g.respondedAt)}</td>
                <td className="px-4 py-3 text-pierre">{g.seats ?? "—"}</td>
              </tr>
            ))}
            {guests.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-pierre">
                  Aucun invité ne correspond.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Panel title="Ajouter un invité manuellement" className="mt-8">
        <ActionForm action={addGuestAction} className="grid gap-4 sm:grid-cols-[1.4fr_1fr_8rem_auto] sm:items-end">
          <Field label="Email" name="email" type="email" required />
          <Field label="Nom" name="displayName" maxLength={80} />
          <Field label="Accompagnants max." name="maxCompanions" type="number" min={0} max={20} defaultValue={settings.defaultMaxCompanions} required />
          <button className="btn btn-primary" type="submit">
            Ajouter
          </button>
        </ActionForm>
        <p className="field-hint">L’ajout n’envoie rien : ouvrez ensuite la fiche pour envoyer l’invitation.</p>
      </Panel>
    </>
  );
}
