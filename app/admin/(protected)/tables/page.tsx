import type { Metadata } from "next";
import { ActionForm } from "@/components/admin/action-form";
import { RoomEditor } from "@/components/admin/room-editor";
import { AdminTitle, Field, Panel } from "@/components/admin/ui";
import { listGuests } from "@/lib/server/admin-data";
import { requireAdmin } from "@/lib/server/auth/session";
import { getAdminSeating } from "@/lib/server/seating";
import { assignSeatAction, deleteTableAction, releaseSeatAction, removeAllTablesAction, saveTableAction } from "../../actions";

export const metadata: Metadata = { title: "Tables" };

type Table = Awaited<ReturnType<typeof getAdminSeating>>[number];

function TableForm({ table }: { table?: Table }) {
  return (
    <ActionForm action={saveTableAction} className="grid grid-cols-2 gap-3 sm:grid-cols-6 sm:items-end">
      <input type="hidden" name="id" value={table?.id ?? ""} />
      <Field label="Nom" name="label" required maxLength={30} defaultValue={table?.label ?? ""} />
      <label>
        <span className="field-label">Forme</span>
        <select className="field" name="shape" defaultValue={table?.shape ?? "round"}>
          <option value="round">Ronde</option>
          <option value="rect">Rectangle</option>
        </select>
      </label>
      <Field label="Places" name="capacity" type="number" min={1} max={30} required defaultValue={table?.capacity ?? 8} />
      <Field label="X (0–1000)" name="x" type="number" min={0} max={1000} required defaultValue={table?.x ?? 500} />
      <Field label="Y (0–640)" name="y" type="number" min={0} max={640} required defaultValue={table?.y ?? 320} />
      <Field label="Rotation (°)" name="rotation" type="number" min={-180} max={180} required defaultValue={table?.rotation ?? 0} />
      <button type="submit" className="btn btn-primary col-span-2 sm:col-span-6">
        {table ? "Enregistrer la table" : "Ajouter la table"}
      </button>
    </ActionForm>
  );
}

export default async function AdminTablesPage() {
  await requireAdmin();
  const [tables, confirmed] = await Promise.all([getAdminSeating(), listGuests("", "attending")]);

  // Guests who still have someone of their party to place.
  const placed = new Map<string, number>();
  for (const t of tables) for (const s of t.seats) if (s.guestId) placed.set(s.guestId, (placed.get(s.guestId) ?? 0) + 1);
  const waiting = confirmed
    .map((g) => ({ ...g, remaining: 1 + (g.companions ?? 0) - (placed.get(g.id) ?? 0) }))
    .filter((g) => g.remaining > 0);

  const sceneTables = tables.map((t) => ({
    ...t,
    seats: t.seats.map((s) => ({ id: s.id, number: s.number, occupied: s.guestId !== null, mine: false })),
  }));

  return (
    <>
      <AdminTitle title="Tables et places" />
      <Panel className="mb-6">
        <RoomEditor tables={sceneTables} />
      </Panel>
      <p className="mb-4 text-sm text-pierre">{waiting.length} invité(s) confirmé(s) avec des personnes à placer.</p>

      <ul className="space-y-3">
        {tables.map((t) => (
          <li key={t.id} className="surface">
            <details>
              <summary className="cursor-pointer px-5 py-4 font-medium">
                {t.label}
                <span className="ml-3 text-sm font-normal text-pierre">
                  {t.seats.filter((s) => s.guestId).length} / {t.capacity} occupées
                </span>
              </summary>
              <div className="space-y-5 border-t border-ligne p-5">
                <TableForm table={t} />
                <ul className="divide-y divide-ligne border-y border-ligne">
                  {t.seats.map((seat) => (
                    <li key={seat.id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                      <span className="w-16 font-medium">Place {seat.number}</span>
                      {seat.guestId ? (
                        <>
                          <span className="min-w-0 flex-1 break-all">
                            {seat.guestName ?? seat.guestEmail}
                            {seat.slot ? ` (accompagnant ${seat.slot})` : ""}
                          </span>
                          <ActionForm action={releaseSeatAction}>
                            <input type="hidden" name="seatId" value={seat.id} />
                            <button type="submit" className="link">
                              Libérer
                            </button>
                          </ActionForm>
                        </>
                      ) : (
                        <ActionForm action={assignSeatAction} className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                          <input type="hidden" name="seatId" value={seat.id} />
                          <select className="field max-w-xs flex-1" name="guestId" aria-label={`Invité pour la place ${seat.number}`} required defaultValue="">
                            <option value="" disabled>
                              Libre — choisir un invité
                            </option>
                            {waiting.map((g) => (
                              <option key={g.id} value={g.id}>
                                {g.displayName ?? g.email} ({g.remaining})
                              </option>
                            ))}
                          </select>
                          <button type="submit" className="link">
                            Attribuer
                          </button>
                        </ActionForm>
                      )}
                    </li>
                  ))}
                </ul>
                <ActionForm action={deleteTableAction} confirm={`Supprimer ${t.label} et ses attributions ?`}>
                  <input type="hidden" name="id" value={t.id} />
                  <button type="submit" className="btn btn-secondary text-erreur">
                    Supprimer la table
                  </button>
                </ActionForm>
              </div>
            </details>
          </li>
        ))}
      </ul>

      <Panel title="Nouvelle table" className="mt-8">
        <TableForm />
      </Panel>

      {tables.length > 0 && (
        <ActionForm action={removeAllTablesAction} confirm="Supprimer toutes les tables ?" className="mt-6">
          <button type="submit" className="btn btn-secondary text-erreur">
            Vider la salle (effacer la disposition d’exemple)
          </button>
        </ActionForm>
      )}
    </>
  );
}
