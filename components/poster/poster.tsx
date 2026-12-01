import Image from "next/image";
import { archClip, ArchOutline } from "@/components/brand/brand-defs";
import { LogoSymbol } from "@/components/brand/logo";
import { Sprig } from "@/components/brand/ornament";
import { dateParts, formatTime } from "@/lib/format";
import type { EventSettings } from "@/lib/validation/event";

type Props = {
  settings: EventSettings;
  /** Print/PDF rendering: original photo file, no lazy loading. */
  print?: boolean;
  /** Load the photo with high priority (LCP). */
  priority?: boolean;
  className?: string;
};

/**
 * Affiche officielle — SOURCE UNIQUE de l'invitation.
 * Le même composant est affiché sur le site (carte de l'enveloppe) et rendu
 * en PNG / PDF par `npm run poster:render` : la fidélité est garantie par
 * construction. Toutes les dimensions sont en `cqw` (largeur du conteneur),
 * la composition est donc identique quelle que soit la taille.
 *
 * Format : 4:5 (1080 × 1350 px · 8 × 10 in).
 */
export function Poster({ settings: s, print = false, priority = false, className = "" }: Props) {
  const d = dateParts(s.date);
  return (
    <div className={`@container w-full ${className}`}>
      <article
        aria-label={`Invitation au ${s.ceremonyTitle.toLowerCase()} de ${s.brideFirstName} et ${s.groomFirstName}`}
        className="relative aspect-[4/5] w-full overflow-hidden bg-ivoire text-nuit"
        style={{ fontSize: "1cqw" }}
      >
        {/* Photo en arche */}
        <div className="absolute" style={{ left: "5.4em", top: "5.2em", width: "44.2em", height: "86.6em" }}>
          <ArchOutline className="absolute inset-0 h-full w-full overflow-visible text-champagne" />
        </div>
        <div className="absolute overflow-hidden" style={{ left: "7em", top: "7.2em", width: "41em", height: "83em", ...archClip }}>
          <Image
            src="/photos/couple-soiree.jpg"
            alt={`${s.brideFirstName} et ${s.groomFirstName}`}
            fill
            unoptimized={print}
            priority={priority || print}
            quality={85}
            sizes="(max-width: 640px) 46vw, 30vw"
            className="object-cover"
            style={{ objectPosition: "50% 30%" }}
          />
        </div>
        <Sprig className="absolute text-ceremonie" style={{ left: "-2.4em", top: "80.5em", width: "15em", height: "15em" }} strokeWidth={1.4} />

        {/* Colonne de texte */}
        <div className="absolute flex flex-col items-start" style={{ left: "54em", right: "5.5em", top: "8em" }}>
          <LogoSymbol className="text-nuit" accent="#80612C" style={{ width: "15em", height: "15em", marginLeft: "-2.6em", marginTop: "-2.5em" }} />
          <p className="font-medium uppercase text-laiton" style={{ fontSize: "1.42em", letterSpacing: "0.3em", lineHeight: 1.7, marginTop: "0.2em" }}>
            Invitation au
            <br />
            {s.ceremonyTitle}
          </p>
          <p className="text-pierre" style={{ fontSize: "1.9em", marginTop: "2.6em" }}>
            Les familles
          </p>
          <p className="font-medium uppercase" style={{ fontSize: "2.2em", letterSpacing: "0.14em", marginTop: "0.2em" }}>
            {s.groomLastName} &amp; {s.brideLastName}
          </p>
          <p className="font-light text-nuit/85" style={{ fontSize: "1.9em", lineHeight: 1.55, marginTop: "0.8em" }}>
            {s.invitationLine}
          </p>

          <div style={{ marginTop: "3.4em" }}>
            <p className="font-light" style={{ fontSize: "7.4em", lineHeight: 1, letterSpacing: "-0.02em" }}>
              {s.brideFirstName}
            </p>
            <p className="font-medium uppercase text-laiton" style={{ fontSize: "1.3em", letterSpacing: "0.32em", marginTop: "1.1em" }}>
              {s.brideLastName}
            </p>
            <p className="font-light italic text-laiton" style={{ fontSize: "4.4em", lineHeight: 1, margin: "0.35em 0 0.2em" }} aria-hidden>
              &amp;
            </p>
            <p className="font-light" style={{ fontSize: "7.4em", lineHeight: 1, letterSpacing: "-0.02em" }}>
              {s.groomFirstName}
            </p>
            <p className="font-medium uppercase text-laiton" style={{ fontSize: "1.3em", letterSpacing: "0.32em", marginTop: "1.1em" }}>
              {s.groomLastName}
            </p>
          </div>

          <span className="block bg-champagne" style={{ width: "5em", height: "0.14em", marginTop: "3.2em" }} />
          <p className="font-light italic text-pierre" style={{ fontSize: "1.95em", lineHeight: 1.5, marginTop: "1.6em" }}>
            {s.welcomeMessage}
          </p>
        </div>

        {/* Bandeau nuit : date, heure, lieu */}
        <div className="absolute inset-x-0 bottom-0 bg-nuit text-ivoire" style={{ top: "95em" }}>
          <div className="absolute flex items-stretch" style={{ left: "7em", right: "6em", top: "4.2em" }}>
            <div className="flex flex-col items-center text-center" style={{ width: "20em" }}>
              <span className="font-medium uppercase text-champagne" style={{ fontSize: "1.28em", letterSpacing: "0.32em" }}>
                {d.weekday}
              </span>
              <span className="font-light" style={{ fontSize: "8.6em", lineHeight: 1.02, letterSpacing: "-0.03em" }}>
                {d.day}
              </span>
              <span className="font-medium uppercase" style={{ fontSize: "1.28em", letterSpacing: "0.26em" }}>
                {d.month} {d.year}
              </span>
            </div>
            <span className="bg-champagne/45" style={{ width: "0.12em", margin: "0.6em 3.4em" }} />
            <div className="flex flex-col items-center justify-center text-center" style={{ width: "13em" }}>
              <span className="font-light" style={{ fontSize: "4.3em", lineHeight: 1 }}>
                {formatTime(s.time)}
              </span>
              <span className="font-medium uppercase text-champagne" style={{ fontSize: "1.2em", letterSpacing: "0.3em", marginTop: "1.4em" }}>
                Cérémonie
              </span>
            </div>
            <span className="bg-champagne/45" style={{ width: "0.12em", margin: "0.6em 3.4em" }} />
            <div className="flex min-w-0 flex-1 flex-col justify-center">
              <span className="font-medium" style={{ fontSize: "1.95em", lineHeight: 1.3 }}>
                {s.venueName}
              </span>
              {s.venueDirections && (
                <span className="font-light text-ivoire/85" style={{ fontSize: "1.45em", lineHeight: 1.5, marginTop: "0.7em" }}>
                  {s.venueDirections}
                </span>
              )}
              <span className="font-medium uppercase text-champagne" style={{ fontSize: "1.2em", letterSpacing: "0.28em", marginTop: "1em" }}>
                {s.venueCity}
              </span>
            </div>
          </div>
          <div className="absolute inset-x-0 flex items-center justify-center" style={{ bottom: "3.4em", gap: "2em" }}>
            <span className="bg-champagne/60" style={{ width: "6em", height: "0.12em" }} />
            <span className="font-light italic text-champagne" style={{ fontSize: "1.95em" }}>
              {s.blessing}
            </span>
            <span className="bg-champagne/60" style={{ width: "6em", height: "0.12em" }} />
          </div>
        </div>
      </article>
    </div>
  );
}
