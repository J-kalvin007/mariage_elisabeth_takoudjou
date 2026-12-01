import type { Metadata } from "next";
import Link from "next/link";
import { Poster } from "@/components/poster/poster";
import { Envelope } from "@/components/site/envelope";
import { InvitationForm } from "@/components/site/invitation-form";
import { PageHeader } from "@/components/site/page-header";
import { coupleNames, formatDotDate } from "@/lib/format";
import { getEventSettings } from "@/lib/server/content";

export const metadata: Metadata = {
  title: "Invitation",
  description: "Découvrez l'invitation, recevez-la par email et confirmez votre présence.",
};

export default async function InvitationPage() {
  const s = await getEventSettings();
  return (
    <>
      <PageHeader overline={s.ceremonyTitle} title="Votre invitation">
        <p>Ouvrez l’enveloppe, recevez l’invitation par email, puis dites-nous si vous serez présent·e.</p>
      </PageHeader>

      <div className="page-shell section grid items-start gap-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
        <Envelope names={coupleNames(s)} date={formatDotDate(s.date)}>
          <Poster settings={s} />
        </Envelope>

        <div className="lg:sticky lg:top-28">
          <h2 className="display text-3xl">Recevoir l’invitation</h2>
          <p className="mt-3 mb-6 text-sm leading-6 text-pierre">
            Vous recevrez le PDF officiel et un lien personnel pour répondre.
          </p>
          <InvitationForm />

          <div className="mt-10 border-t border-ligne pt-8">
            <h2 className="display text-2xl">Confirmer sa présence</h2>
            <p className="mt-3 text-sm leading-6 text-pierre">
              La réponse se fait avec le lien reçu par email. Demander ou télécharger l’invitation ne confirme pas votre venue.
            </p>
            <Link href="/presence" className="btn btn-secondary mt-5">
              Répondre à l’invitation
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
