import type { Metadata } from "next";
import { ActionForm } from "@/components/admin/action-form";
import { AdminTitle, Area, Check, Field, Panel } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/server/auth/session";
import { getEventSettings } from "@/lib/server/content";
import { updateSettingsAction } from "../../actions";

export const metadata: Metadata = { title: "Événement" };

export default async function AdminEventPage() {
  await requireAdmin();
  const s = await getEventSettings();
  const contacts = Array.from({ length: 6 }, (_, i) => s.contacts[i] ?? { role: "", name: "", phone: "", email: "" });

  return (
    <>
      <AdminTitle title="Événement" />
      <p className="mb-6 border-l-2 border-champagne pl-4 text-sm">
        Après un changement de nom, date, heure, lieu ou formule, régénérez l’affiche et le PDF (`npm run poster:render`).
      </p>
      <ActionForm action={updateSettingsAction} className="space-y-5">
        <Panel title="Les mariés">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Prénom de la mariée" name="brideFirstName" defaultValue={s.brideFirstName} required />
            <Field label="Nom de famille de la mariée" name="brideLastName" defaultValue={s.brideLastName} required />
            <Field label="Prénom du marié" name="groomFirstName" defaultValue={s.groomFirstName} required />
            <Field label="Nom de famille du marié" name="groomLastName" defaultValue={s.groomLastName} required />
          </div>
        </Panel>

        <Panel title="La cérémonie">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Intitulé" name="ceremonyTitle" defaultValue={s.ceremonyTitle} required />
            <Field label="Date" name="date" type="date" defaultValue={s.date} required />
            <Field label="Heure" name="time" type="time" defaultValue={s.time} required />
            <Field label="Lieu" name="venueName" defaultValue={s.venueName} required className="sm:col-span-2" />
            <Field label="Ville" name="venueCity" defaultValue={s.venueCity} required />
            <Field label="Indications d’accès" name="venueDirections" defaultValue={s.venueDirections} className="sm:col-span-3" />
            <Field label="Lien de carte (Google Maps…)" name="mapsUrl" type="url" defaultValue={s.mapsUrl} className="sm:col-span-3" />
          </div>
        </Panel>

        <Panel title="Textes de l’invitation">
          <div className="grid gap-4">
            <Field label="Formule d’invitation" name="invitationLine" defaultValue={s.invitationLine} required />
            <Field label="Message de bienvenue" name="welcomeMessage" defaultValue={s.welcomeMessage} required />
            <Field label="Bénédiction" name="blessing" defaultValue={s.blessing} required />
            <Area label="Consignes vestimentaires" name="dressCode" defaultValue={s.dressCode} maxLength={1200} />
          </div>
        </Panel>

        <Panel title="Contacts publiés (lignes vides ignorées)">
          <div className="space-y-3">
            {contacts.map((c, i) => (
              <fieldset key={i} className="grid gap-3 border-b border-ligne pb-3 sm:grid-cols-4">
                <legend className="sr-only">Contact {i + 1}</legend>
                <Field label="Rôle" name={`contact.${i}.role`} defaultValue={c.role} />
                <Field label="Nom" name={`contact.${i}.name`} defaultValue={c.name} />
                <Field label="Téléphone" name={`contact.${i}.phone`} defaultValue={c.phone} />
                <Field label="Email" name={`contact.${i}.email`} type="email" defaultValue={c.email} />
              </fieldset>
            ))}
          </div>
        </Panel>

        <Panel title="Dédicace (page Contact)">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Titre" name="dedication.title" defaultValue={s.dedication.title} required />
            <Field label="Signature" name="dedication.signature" defaultValue={s.dedication.signature} required />
            <Area label="Message" name="dedication.text" defaultValue={s.dedication.text} required rows={5} className="sm:col-span-2" />
            <Field label="Mention discrète" name="dedication.role" defaultValue={s.dedication.role} />
            <Field label="Email professionnel" name="developer.email" type="email" defaultValue={s.developer.email} />
            <Field label="Téléphone professionnel" name="developer.phone" defaultValue={s.developer.phone} />
            <Field label="Site professionnel" name="developer.website" type="url" defaultValue={s.developer.website} />
          </div>
        </Panel>

        <Panel title="Réponses et plan de table">
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="field-label">Plan de table</span>
              <select className="field" name="seatingMode" defaultValue={s.seatingMode}>
                <option value="free">Choix libre par les invités confirmés</option>
                <option value="assigned">Consultation (places attribuées par vous)</option>
                <option value="hidden">Masqué</option>
              </select>
            </label>
            <Field label="Accompagnants max. par défaut" name="defaultMaxCompanions" type="number" min={0} max={10} defaultValue={s.defaultMaxCompanions} required />
            <Check label="Afficher la mention « disposition d’exemple »" name="seatingIsExample" defaultChecked={s.seatingIsExample} />
            <Check label="Réponses de présence ouvertes" name="rsvpOpen" defaultChecked={s.rsvpOpen} />
          </div>
        </Panel>

        <button type="submit" className="btn btn-primary">
          Enregistrer les informations
        </button>
      </ActionForm>
    </>
  );
}
