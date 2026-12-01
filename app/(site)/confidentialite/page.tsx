import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/site/page-header";

export const metadata: Metadata = { title: "Confidentialité" };

const SECTIONS = [
  {
    title: "Ce que nous collectons",
    body: "Votre adresse email, votre nom si vous l'indiquez, votre réponse de présence (avec le nombre d'accompagnants et votre mot éventuel), vos places choisies et le nombre de téléchargements de l'invitation. Aucune adresse IP n'est conservée en clair. En cas de panne, des informations techniques (page concernée et message d'erreur, adresses email et liens personnels masqués) sont enregistrées pour la corriger.",
  },
  {
    title: "Pourquoi",
    body: "Uniquement pour vous envoyer l'invitation, enregistrer votre réponse et organiser la réception. Ces données ne sont ni vendues, ni partagées à des fins commerciales.",
  },
  {
    title: "Qui y a accès",
    body: "Seul l'administrateur du site, désigné par la famille. Aucune liste d'invités n'est publiée : le plan de table public n'affiche que les places libres ou occupées.",
  },
  {
    title: "Prestataires techniques",
    body: "Le site est hébergé par un prestataire d'hébergement web, les données dans une base PostgreSQL managée et les emails sont acheminés par un service d'envoi (SMTP).",
  },
  {
    title: "Cookies",
    body: "Aucun cookie publicitaire ni de mesure d'audience. Un cookie technique mémorise votre lien personnel pour répondre à l'invitation, et une mémoire de session évite de rejouer l'animation d'ouverture.",
  },
  {
    title: "Conservation et suppression",
    body: "Les données sont conservées pour l'organisation du mariage puis supprimées dans les trois mois qui suivent la cérémonie. Vous pouvez demander à tout moment leur suppression auprès de la famille.",
  },
];

export default function ConfidentialitePage() {
  return (
    <>
      <PageHeader overline="Vos données" title="Confidentialité">
        <p>En clair, sans jargon.</p>
      </PageHeader>
      <div className="page-shell section max-w-3xl">
        {SECTIONS.map((s) => (
          <section key={s.title} className="border-b border-ligne py-7 first:pt-0">
            <h2 className="text-xl font-medium">{s.title}</h2>
            <p className="prose-body mt-3 text-pierre">{s.body}</p>
          </section>
        ))}
        <p className="mt-8">
          <Link href="/contact" className="link">
            Contacter la famille
          </Link>
        </p>
      </div>
    </>
  );
}
