import type { Metadata } from "next";
import Image from "next/image";
import { archClip } from "@/components/brand/brand-defs";
import { Sprig } from "@/components/brand/ornament";
import { PageHeader } from "@/components/site/page-header";
import { getEventSettings } from "@/lib/server/content";

export const metadata: Metadata = {
  title: "Contact",
  description: "Les personnes à contacter pour le mariage d'Élisabeth et Habib.",
};

const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

export default async function ContactPage() {
  const s = await getEventSettings();
  const contacts = s.contacts.filter((c) => c.name || c.phone || c.email);
  const dev = s.developer;

  return (
    <>
      <PageHeader overline="Une question ?" title="Contact">
        <p>Les personnes de référence pour l’organisation.</p>
      </PageHeader>

      <section className="page-shell section">
        {contacts.length === 0 ? (
          <p className="lead">Les coordonnées de contact seront communiquées prochainement.</p>
        ) : (
          <ul className="grid gap-px border border-ligne bg-ligne sm:grid-cols-2 lg:grid-cols-3">
            {contacts.map((c, i) => (
              <li key={i} className="bg-porcelaine p-6">
                <p className="surtitre">{c.role}</p>
                {c.name && <p className="mt-3 text-xl font-light">{c.name}</p>}
                {c.phone && (
                  <p className="mt-3">
                    <a href={telHref(c.phone)} className="link">
                      {c.phone}
                    </a>
                  </p>
                )}
                {c.email && (
                  <p className="mt-1 break-all">
                    <a href={`mailto:${c.email}`} className="link">
                      {c.email}
                    </a>
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="on-dark relative overflow-hidden bg-nuit text-ivoire">
        <Sprig className="pointer-events-none absolute -left-12 -top-10 h-56 w-56 text-champagne/50" />
        <div className="page-shell section grid items-center gap-12 md:grid-cols-[0.8fr_1.2fr] md:gap-20">
          <div className="relative mx-auto aspect-[3/4] w-full max-w-xs" style={archClip}>
            <Image
              src="/photos/couple-tendresse.jpg"
              alt={`${s.brideFirstName} et ${s.groomFirstName}, portrait en noir et blanc`}
              fill
              sizes="(max-width: 768px) 80vw, 20rem"
              className="object-cover"
            />
          </div>
          <figure className="reveal">
            <p className="surtitre">{s.dedication.title}</p>
            <blockquote className="mt-6 text-[clamp(1.2rem,1.05rem+0.8vw,1.6rem)] font-light italic leading-[1.75]">
              <p>« {s.dedication.text} »</p>
            </blockquote>
            <figcaption className="mt-8">
              <p className="font-light">{s.dedication.signature}</p>
              {s.dedication.role && <p className="mt-3 text-xs tracking-[0.18em] text-champagne">{s.dedication.role}</p>}
              {(dev.email || dev.phone || dev.website) && (
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ivoire/70">
                  {dev.email && (
                    <a href={`mailto:${dev.email}`} className="link">
                      {dev.email}
                    </a>
                  )}
                  {dev.phone && (
                    <a href={telHref(dev.phone)} className="link">
                      {dev.phone}
                    </a>
                  )}
                  {dev.website && (
                    <a href={dev.website} className="link" target="_blank" rel="noopener noreferrer">
                      {dev.website.replace(/^https?:\/\//, "")}
                    </a>
                  )}
                </p>
              )}
            </figcaption>
          </figure>
        </div>
      </section>
    </>
  );
}
