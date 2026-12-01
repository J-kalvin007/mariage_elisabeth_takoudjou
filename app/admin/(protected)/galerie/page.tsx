import type { Metadata } from "next";
import Image from "next/image";
import { ActionForm } from "@/components/admin/action-form";
import { AdminTitle, Check, Field, Panel } from "@/components/admin/ui";
import { listAllPhotos } from "@/lib/server/admin-data";
import { requireAdmin } from "@/lib/server/auth/session";
import { deletePhotoAction, movePhotoAction, updatePhotoAction, uploadPhotoAction } from "../../actions";

export const metadata: Metadata = { title: "Galerie" };

export default async function AdminGalleryPage() {
  await requireAdmin();
  const photos = await listAllPhotos();
  return (
    <>
      <AdminTitle title="Galerie" />
      <Panel title="Ajouter une photo" className="mb-8">
        <ActionForm action={uploadPhotoAction} className="grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="field-label">Fichier (JPEG, PNG ou WebP — 3,8 Mo maximum)</span>
            <input className="field" type="file" name="file" accept="image/jpeg,image/png,image/webp" required />
          </label>
          <Field label="Description de la photo (texte alternatif)" name="alt" required maxLength={240} />
          <Field label="Crédit (facultatif)" name="credit" maxLength={120} />
          <button type="submit" className="btn btn-primary sm:col-span-2">
            Téléverser
          </button>
        </ActionForm>
      </Panel>

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((p) => (
          <li key={p.id} className="surface p-4">
            <div className="relative mb-4 aspect-[4/3] bg-ligne">
              <Image src={p.src} alt={p.alt} fill sizes="24rem" className="object-contain" />
            </div>
            <ActionForm action={updatePhotoAction} className="grid gap-3">
              <input type="hidden" name="id" value={p.id} />
              <Field label="Description" name="alt" required defaultValue={p.alt} maxLength={240} />
              <Field label="Crédit" name="credit" defaultValue={p.credit ?? ""} maxLength={120} />
              <Check label="Visible sur le site" name="published" defaultChecked={p.published} />
              <button type="submit" className="btn btn-primary">
                Enregistrer
              </button>
            </ActionForm>
            <div className="mt-3 flex flex-wrap gap-2">
              {(["up", "down"] as const).map((direction) => (
                <ActionForm key={direction} action={movePhotoAction}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="direction" value={direction} />
                  <button type="submit" className="btn btn-secondary" aria-label={direction === "up" ? "Avancer" : "Reculer"}>
                    {direction === "up" ? "←" : "→"}
                  </button>
                </ActionForm>
              ))}
              <ActionForm action={deletePhotoAction} confirm="Supprimer cette photo ?">
                <input type="hidden" name="id" value={p.id} />
                <button type="submit" className="btn btn-secondary text-erreur">
                  Supprimer
                </button>
              </ActionForm>
            </div>
          </li>
        ))}
      </ul>
      <p className="field-hint mt-6">
        L’affiche, l’accueil, l’ouverture animée et la dédicace utilisent des photos dédiées : voir le guide des contenus pour les
        remplacer.
      </p>
    </>
  );
}
