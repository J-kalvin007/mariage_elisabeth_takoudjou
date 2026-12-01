import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/site/page-header";
import { RsvpForm } from "@/components/site/rsvp-form";
import { formatDateTime } from "@/lib/format";
import { getEventSettings } from "@/lib/server/content";
import { currentGuest } from "@/lib/server/guest-session";
import { getRsvp } from "@/lib/server/guests";
import { forgetGuestAction } from "./actions";

export const metadata: Metadata = {
  title: "Confirmer ma présence",
  robots: { index: false },
};

export default function PresencePage({ searchParams }: PageProps<"/presence">) {
  return (
    <>
      <PageHeader overline="Réponse à l’invitation" title="Serez-vous des nôtres ?">
        <p>Votre réponse aide les familles à préparer la journée. Vous pourrez la modifier.</p>
      </PageHeader>
      <div className="page-shell section max-w-3xl">
        <Suspense fallback={<div className="surface h-80 animate-pulse" aria-label="Chargement" />}>
          <PresenceContent searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function PresenceContent({ searchParams }: { searchParams: PageProps<"/presence">["searchParams"] }) {
  const [{ lien }, guest, settings] = await Promise.all([searchParams, currentGuest(), getEventSettings()]);

  if (!guest) {
    return (
      <div className="surface p-6 sm:p-9">
        {lien === "invalide" && (
          <p role="alert" className="field-error mb-4">
            Ce lien n’est plus valide. Demandez à recevoir à nouveau votre invitation.
          </p>
        )}
        <h2 className="display text-2xl">Utilisez votre lien personnel</h2>
        <p className="prose-body mt-3 text-pierre">
          Pour éviter les fausses réponses, la confirmation se fait uniquement avec le lien envoyé à votre adresse email, en même
          temps que l’invitation.
        </p>
        <Link href="/invitation" className="btn btn-primary mt-6">
          Recevoir mon invitation
        </Link>
      </div>
    );
  }

  const rsvp = await getRsvp(guest.id);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-pierre">
          Réponse pour <span className="font-medium break-all text-nuit">{guest.displayName ?? guest.email}</span>
        </p>
        <form action={forgetGuestAction}>
          <button type="submit" className="link text-pierre">
            Ce n’est pas moi
          </button>
        </form>
      </div>

      {rsvp && (
        <p className="mb-6 border-l-2 border-champagne pl-4 text-sm">
          Réponse enregistrée le {formatDateTime(rsvp.updatedAt)} :{" "}
          <strong className="font-medium">
            {rsvp.status === "attending"
              ? `présent·e${rsvp.companions ? ` avec ${rsvp.companions} accompagnant(s)` : ""}`
              : "absent·e"}
          </strong>
          .
        </p>
      )}

      {settings.rsvpOpen ? (
        <RsvpForm
          maxCompanions={guest.maxCompanions}
          current={rsvp ? { status: rsvp.status, companions: rsvp.companions, message: rsvp.message } : null}
          seating={settings.seatingMode !== "hidden"}
        />
      ) : (
        <p className="surface p-6">Les réponses sont désormais closes. Pour tout changement, contactez la famille.</p>
      )}

      <p className="mt-6 text-sm">
        <a href="/api/invitation/pdf" className="link">
          Télécharger l’invitation (PDF)
        </a>
      </p>
    </>
  );
}
