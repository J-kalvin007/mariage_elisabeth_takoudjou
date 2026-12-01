import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { formatLongDate, formatTime, mapsSearchUrl } from "@/lib/format";
import { getEventSettings } from "@/lib/server/content";

export const metadata: Metadata = {
  title: "Le lieu",
  description: "Adresse et indications pour rejoindre la cérémonie à Lomé.",
};

export default async function LieuPage() {
  const s = await getEventSettings();
  return (
    <>
      <PageHeader overline="La cérémonie" title="Le lieu">
        <p className="first-letter:uppercase">
          {formatLongDate(s.date)} à {formatTime(s.time)}.
        </p>
      </PageHeader>

      <div className="page-shell section grid gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          <h2 className="display text-3xl sm:text-4xl">{s.venueName}</h2>
          <span className="rule mt-6" />
          {s.venueDirections && <p className="lead mt-6">{s.venueDirections}</p>}
          <p className="mt-2 font-medium">{s.venueCity}</p>
          <div className="mt-8 flex flex-col gap-3 xs:flex-row">
            <a className="btn btn-primary" href={mapsSearchUrl(s)} target="_blank" rel="noopener noreferrer">
              Ouvrir l’itinéraire
              <span className="sr-only"> (nouvel onglet)</span>
            </a>
          </div>
          {!s.mapsUrl && (
            <p className="field-hint mt-3">
              Le bouton lance une recherche cartographique : la position exacte sera précisée ultérieurement.
            </p>
          )}
        </div>

        {/* Schéma indicatif des repères — volontairement non géographique. */}
        <figure className="surface p-6 sm:p-10">
          <ol className="relative ml-3 border-l border-champagne">
            {[
              { title: "Avédji", text: "Quartier de Lomé" },
              { title: "Carrefour Limousine", text: "Point de repère principal" },
              { title: "Station April", text: "Prendre le von (la ruelle) de la station" },
              { title: s.venueName, text: "La cérémonie" },
            ].map((step, i, all) => (
              <li key={step.title} className="relative pb-8 pl-8 last:pb-0">
                <span
                  aria-hidden
                  className={`absolute -left-[7px] top-1.5 h-[13px] w-[13px] rotate-45 border border-laiton ${i === all.length - 1 ? "bg-laiton" : "bg-porcelaine"}`}
                />
                <p className="font-medium">{step.title}</p>
                <p className="text-sm text-pierre">{step.text}</p>
              </li>
            ))}
          </ol>
          <figcaption className="field-hint mt-8">Repères d’après l’invitation. Schéma sans échelle.</figcaption>
        </figure>
      </div>
    </>
  );
}
