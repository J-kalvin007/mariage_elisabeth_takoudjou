import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/admin/action-form";
import { AdminTitle, Area, Field, Panel } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/format";
import { getGuestDetail } from "@/lib/server/admin-data";
import { requireAdmin } from "@/lib/server/auth/session";
import { uuid } from "@/lib/validation/admin";
import { deleteGuestAction, recordRsvpAction, resendInvitationAction, updateGuestAction } from "../../../actions";

export const metadata: Metadata = { title: "Fiche invité" };

const KINDS = {
  invitation: "Invitation",
  rsvp_attending: "Confirmation de présence",
  rsvp_declined: "Confirmation d’absence",
  admin_notice: "Notification administrateur",
} as const;

const STATUSES = { pending: "En attente", sending: "En cours", sent: "Accepté", failed: "Échec" } as const;

export default async function GuestPage({ params }: PageProps<"/admin/invites/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const detail = await getGuestDetail(id);
  if (!detail) notFound();
  const { guest, rsvp, emails, downloads } = detail;
  const hidden = <input type="hidden" name="id" value={guest.id} />;

  return (
    <>
      <Link href="/admin/invites" className="link text-sm">
        ← Tous les invités
      </Link>
      <AdminTitle title={guest.email} />

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Fiche">
          <dl className="mb-5 grid grid-cols-2 gap-2 text-sm">
            <dt className="text-pierre">Origine</dt>
            <dd>{guest.source === "self" ? "Demande sur le site" : "Ajout manuel"}</dd>
            <dt className="text-pierre">Enregistré le</dt>
            <dd>{formatDateTime(guest.createdAt)}</dd>
            <dt className="text-pierre">Dernière demande</dt>
            <dd>{formatDateTime(guest.invitationRequestedAt)}</dd>
            <dt className="text-pierre">Téléchargements</dt>
            <dd>{downloads}</dd>
          </dl>
          <ActionForm action={updateGuestAction} className="grid gap-4 sm:grid-cols-2">
            {hidden}
            <Field label="Nom" name="displayName" defaultValue={guest.displayName ?? ""} maxLength={80} />
            <Field label="Accompagnants max." name="maxCompanions" type="number" min={0} max={20} defaultValue={guest.maxCompanions} required />
            <button className="btn btn-primary sm:col-span-2" type="submit">
              Enregistrer
            </button>
          </ActionForm>
        </Panel>

        <Panel title="Réponse de présence">
          <p className="mb-4 text-sm text-pierre">
            {rsvp
              ? `${rsvp.status === "attending" ? "Présent" : "Absent"} · mise à jour le ${formatDateTime(rsvp.updatedAt)}${rsvp.recordedByAdmin ? " (saisie par l’administrateur)" : ""}`
              : "Aucune réponse."}
          </p>
          <ActionForm action={recordRsvpAction} className="grid gap-4 sm:grid-cols-2">
            {hidden}
            <label>
              <span className="field-label">Réponse (par téléphone, de vive voix…)</span>
              <select className="field" name="status" defaultValue={rsvp?.status ?? "attending"}>
                <option value="attending">Présent</option>
                <option value="declined">Absent</option>
                <option value="none">Effacer la réponse</option>
              </select>
            </label>
            <Field label="Accompagnants" name="companions" type="number" min={0} max={20} defaultValue={rsvp?.companions ?? 0} />
            <Area label="Message" name="message" className="sm:col-span-2" defaultValue={rsvp?.message ?? ""} maxLength={500} />
            <button className="btn btn-secondary sm:col-span-2" type="submit">
              Enregistrer la réponse
            </button>
          </ActionForm>
        </Panel>

        <Panel title="Emails" className="lg:col-span-2">
          <ActionForm action={resendInvitationAction}>
            {hidden}
            <button className="btn btn-primary" type="submit">
              Envoyer l’invitation
            </button>
          </ActionForm>
          <ul className="mt-5 divide-y divide-ligne text-sm">
            {emails.map((m) => (
              <li key={m.id} className="flex flex-wrap justify-between gap-2 py-3">
                <span>{KINDS[m.kind]}</span>
                <span className={m.status === "failed" ? "text-erreur" : "text-pierre"}>
                  {STATUSES[m.status]}
                  {m.lastErrorCode ? ` (${m.lastErrorCode})` : ""} · {m.attempts} tentative(s) · {formatDateTime(m.sentAt ?? m.createdAt)}
                </span>
              </li>
            ))}
            {emails.length === 0 && <li className="py-3 text-pierre">Aucun email.</li>}
          </ul>
        </Panel>

        <Panel title="Suppression des données" className="lg:col-span-2">
          <ActionForm action={deleteGuestAction} confirm="Supprimer définitivement cet invité et toutes ses données ?">
            {hidden}
            <button type="submit" className="btn btn-secondary text-erreur">
              Supprimer cet invité
            </button>
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
