import Image from "next/image";
import Link from "next/link";
import { archClip, ArchOutline } from "@/components/brand/brand-defs";
import { Sprig } from "@/components/brand/ornament";
import { Countdown } from "@/components/site/countdown";
import { Intro } from "@/components/site/intro";
import { coupleNames, dateParts, eventTimestamp, formatDotDate, formatLongDate, formatTime } from "@/lib/format";
import { getEventSettings, getPhotos, getProgram } from "@/lib/server/content";

export default async function HomePage() {
  const [s, program, photos] = await Promise.all([getEventSettings(), getProgram(), getPhotos()]);
  const d = dateParts(s.date);

  return (
    <>
      <Intro names={coupleNames(s)} date={formatDotDate(s.date)} />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="page-shell grid items-center gap-10 py-10 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div className="order-2 lg:order-1">
            <p className="surtitre">{s.ceremonyTitle}</p>
            <h1 className="display mt-5 text-[clamp(3.2rem,2rem+6vw,6.5rem)]">
              {s.brideFirstName}
              <span className="block font-light italic text-laiton text-[0.55em] leading-tight">&amp;</span>
              {s.groomFirstName}
            </h1>
            <span className="rule mt-8" />
            <p className="mt-6 text-lg font-normal first-letter:uppercase">
              {formatLongDate(s.date)} · {formatTime(s.time)}
            </p>
            <p className="mt-1 text-pierre">
              {s.venueName}, {s.venueCity}
            </p>
            <p className="lead mt-6 max-w-md">
              Les familles {s.groomLastName.toUpperCase()} et {s.brideLastName.toUpperCase()} {s.invitationLine}.
            </p>
            <div className="mt-8 flex flex-col gap-3 xs:flex-row">
              <Link href="/invitation" className="btn btn-primary">
                Ouvrir l’invitation
              </Link>
              <Link href="/programme" className="btn btn-secondary">
                Voir le programme
              </Link>
            </div>
            <div className="mt-10">
              <Countdown target={eventTimestamp(s.date, s.time, s.timezone)} />
            </div>
          </div>

          <div className="order-1 mx-auto w-full max-w-[26rem] lg:order-2 lg:max-w-[31rem]">
            <div className="relative p-3">
              <ArchOutline className="absolute inset-0 h-full w-full overflow-visible text-champagne" />
              <div className="relative aspect-[4/5] bg-ligne" style={archClip}>
                <Image
                  src="/photos/couple-soiree.jpg"
                  alt={`${s.brideFirstName} et ${s.groomFirstName}`}
                  fill
                  priority
                  sizes="(max-width: 1024px) 90vw, 31rem"
                  className="object-cover object-[50%_30%]"
                />
              </div>
              <Sprig className="pointer-events-none absolute -bottom-6 -left-8 h-36 w-36 text-ceremonie sm:h-44 sm:w-44" />
            </div>
          </div>
        </div>
      </section>

      {/* Invitation */}
      <section className="on-dark bg-nuit text-ivoire">
        <div className="page-shell section grid items-center gap-10 md:grid-cols-[auto_1fr] md:gap-20">
          <div className="reveal text-center md:text-left">
            <p className="surtitre">{d.weekday}</p>
            <p className="display mt-2 text-[clamp(6rem,4rem+10vw,11rem)] leading-none">{d.day}</p>
            <p className="text-sm font-medium uppercase tracking-[0.3em]">
              {d.month} {d.year}
            </p>
          </div>
          <div className="reveal">
            <h2 className="display h-section">{s.welcomeMessage}</h2>
            <p className="mt-6 max-w-lg font-light leading-8 text-ivoire/85">
              Recevez l’invitation officielle par email, puis indiquez-nous si vous serez des nôtres. Les deux démarches sont
              distinctes : demander l’invitation ne vaut pas confirmation de présence.
            </p>
            <div className="mt-8 flex flex-col gap-3 xs:flex-row">
              <Link href="/invitation" className="btn btn-primary">
                Recevoir l’invitation
              </Link>
              <Link href="/presence" className="btn btn-secondary">
                Confirmer ma présence
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Programme */}
      {program.length > 0 && (
        <section className="page-shell section">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="surtitre">Les temps forts</p>
              <h2 className="display h-section mt-3">Le programme</h2>
            </div>
            <Link href="/programme" className="link text-sm font-medium">
              Tout le déroulé
            </Link>
          </div>
          <ol className="mt-10 grid gap-px border-y border-ligne bg-ligne md:grid-cols-3">
            {program.slice(0, 3).map((item) => {
              const day = dateParts(item.day);
              return (
                <li key={item.id} className="reveal bg-ivoire py-8 md:px-7 md:first:pl-0 md:last:pr-0">
                  <p className="text-sm font-medium text-laiton">
                    {day.weekday} {day.day} {day.month.toLowerCase()}
                  </p>
                  {item.time && (
                    <p className="mt-3 text-3xl font-light">
                      {item.timePrefix && <span className="mr-2 text-sm text-pierre">{item.timePrefix}</span>}
                      {formatTime(item.time)}
                    </p>
                  )}
                  <h3 className="mt-4 text-lg font-medium">{item.title}</h3>
                  {item.location && <p className="mt-1 text-sm leading-6 text-pierre">{item.location}</p>}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {/* Galerie */}
      {photos.length > 0 && (
        <section className="border-t border-ligne bg-porcelaine">
          <div className="page-shell section">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="surtitre">Eux deux</p>
                <h2 className="display h-section mt-3">En images</h2>
              </div>
              <Link href="/galerie" className="link text-sm font-medium">
                Voir la galerie
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3">
              {photos.slice(0, 3).map((p, i) => (
                <Link
                  key={p.id}
                  href="/galerie"
                  className={`reveal relative block aspect-[3/4] overflow-hidden bg-ligne ${i === 1 ? "md:translate-y-8" : ""} ${i === 2 ? "col-span-2 aspect-[4/3] md:col-span-1 md:aspect-[3/4]" : ""}`}
                >
                  <Image src={p.src} alt={p.alt} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover object-[50%_20%]" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Informations pratiques */}
      <section className="page-shell section">
        <p className="surtitre">Informations pratiques</p>
        <ul className="mt-8 grid gap-x-12 md:grid-cols-2">
          {[
            { href: "/lieu", title: "Le lieu", text: s.venueName },
            { href: "/couleurs", title: "Les couleurs", text: "La palette de la fête et les consignes vestimentaires." },
            { href: "/plan-de-table", title: "Le plan de table", text: "Découvrir la salle et retrouver sa place." },
            { href: "/contact", title: "Contact", text: "Les personnes à joindre pour toute question." },
          ].map((l) => (
            <li key={l.href} className="border-t border-ligne">
              <Link href={l.href} className="group flex min-h-24 items-center justify-between gap-6 py-5">
                <span>
                  <span className="block text-xl font-light">{l.title}</span>
                  <span className="mt-1 block text-sm text-pierre">{l.text}</span>
                </span>
                <span aria-hidden className="text-laiton transition-transform group-hover:translate-x-1">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
