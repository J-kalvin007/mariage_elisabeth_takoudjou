import type { Metadata } from "next";
import { ActionForm } from "@/components/admin/action-form";
import { AdminTitle, Area, Check, Field, Panel } from "@/components/admin/ui";
import { formatLongDate, formatTime } from "@/lib/format";
import { listAllPhotos, listAllProgram } from "@/lib/server/admin-data";
import { requireAdmin } from "@/lib/server/auth/session";
import { getEventSettings } from "@/lib/server/content";
import { deleteProgramItemAction, moveProgramItemAction, saveProgramItemAction } from "../../actions";

export const metadata: Metadata = { title: "Programme" };

type Item = Awaited<ReturnType<typeof listAllProgram>>[number];
type PhotoOption = { src: string; alt: string };

function ItemForm({ item, photos, defaultDay }: { item?: Item; photos: PhotoOption[]; defaultDay: string }) {
  return (
    <ActionForm action={saveProgramItemAction} className="grid gap-4 sm:grid-cols-3">
      <input type="hidden" name="id" value={item?.id ?? ""} />
      <Field label="Date" name="day" type="date" required defaultValue={item?.day ?? defaultDay} />
      <Field label="Heure" name="time" type="time" defaultValue={item?.time ?? ""} />
      <Field label="Précision d’heure" name="timePrefix" placeholder="à partir de" maxLength={30} defaultValue={item?.timePrefix ?? ""} />
      <Field label="Titre" name="title" required maxLength={120} defaultValue={item?.title ?? ""} className="sm:col-span-3" />
      <Area label="Description" name="description" maxLength={800} defaultValue={item?.description ?? ""} className="sm:col-span-3" />
      <Field label="Lieu" name="location" maxLength={160} defaultValue={item?.location ?? ""} />
      <Field label="Indication complémentaire" name="note" maxLength={240} defaultValue={item?.note ?? ""} />
      <label>
        <span className="field-label">Photo</span>
        <select className="field" name="imagePath" defaultValue={item?.imagePath ?? ""}>
          <option value="">Aucune</option>
          {photos.map((p) => (
            <option key={p.src} value={p.src}>
              {p.alt.slice(0, 60)}
            </option>
          ))}
        </select>
      </label>
      <Check label="Visible sur le site" name="published" defaultChecked={item?.published ?? true} />
      <button type="submit" className="btn btn-primary sm:col-start-3">
        {item ? "Enregistrer" : "Ajouter l’étape"}
      </button>
    </ActionForm>
  );
}

export default async function AdminProgramPage() {
  await requireAdmin();
  const [items, photos, settings] = await Promise.all([listAllProgram(), listAllPhotos(), getEventSettings()]);
  return (
    <>
      <AdminTitle title="Programme" />
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id} className="surface">
            <details>
              <summary className="cursor-pointer px-5 py-4">
                <span className="font-medium">{item.title}</span>
                <span className="block text-sm text-pierre">
                  {formatLongDate(item.day)} {formatTime(item.time)} {item.published ? "" : "· masquée"}
                </span>
              </summary>
              <div className="border-t border-ligne p-5">
                <ItemForm item={item} photos={photos} defaultDay={settings.date} />
                <div className="mt-5 flex flex-wrap items-start gap-3 border-t border-ligne pt-4">
                  {(["up", "down"] as const).map((direction) => (
                    <ActionForm key={direction} action={moveProgramItemAction}>
                      <input type="hidden" name="id" value={item.id} />
                      <input type="hidden" name="direction" value={direction} />
                      <button type="submit" className="btn btn-secondary">
                        {direction === "up" ? "↑ Monter" : "↓ Descendre"}
                      </button>
                    </ActionForm>
                  ))}
                  <ActionForm action={deleteProgramItemAction} confirm="Supprimer cette étape ?">
                    <input type="hidden" name="id" value={item.id} />
                    <button type="submit" className="btn btn-secondary text-erreur">
                      Supprimer
                    </button>
                  </ActionForm>
                </div>
              </div>
            </details>
          </li>
        ))}
      </ul>
      <Panel title="Nouvelle étape" className="mt-8">
        <ItemForm photos={photos} defaultDay={settings.date} />
      </Panel>
    </>
  );
}
