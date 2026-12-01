import type { Metadata } from "next";
import Image from "next/image";
import { Rosette } from "@/components/brand/ornament";
import { PageHeader } from "@/components/site/page-header";
import { dateParts, formatTime } from "@/lib/format";
import { getEventSettings, getProgram, type ProgramItem } from "@/lib/server/content";

export const metadata: Metadata = {
  title: "Programme",
  description: "Le déroulé des célébrations du mariage d'Élisabeth et Habib.",
};

function groupByDay(items: ProgramItem[]) {
  const days = new Map<string, ProgramItem[]>();
  for (const item of items) days.set(item.day, [...(days.get(item.day) ?? []), item]);
  return [...days.entries()];
}

export default async function ProgrammePage() {
  const [items, s] = await Promise.all([getProgram(), getEventSettings()]);
  return (
    <>
      <PageHeader overline="Les célébrations" title="Le programme">
        <p>Les temps forts, jour après jour.</p>
      </PageHeader>

      <div className="page-shell section max-w-4xl">
        {items.length === 0 && <p className="lead">Le programme sera publié très bientôt.</p>}
        {groupByDay(items).map(([day, events]) => {
          const d = dateParts(day);
          const isMain = day === s.date;
          return (
            <section key={day} className="reveal grid gap-x-10 gap-y-6 pb-14 last:pb-0 md:grid-cols-[11rem_1fr]">
              <h2 className="md:sticky md:top-28 md:self-start">
                <span className="surtitre block">{d.weekday}</span>
                <span className="mt-1 block text-6xl font-light leading-none">{d.day}</span>
                <span className="mt-2 block text-sm font-medium uppercase tracking-[0.24em]">{d.month}</span>
                {isMain && <span className="mt-3 inline-block border border-champagne px-3 py-1 text-xs text-laiton">Jour J</span>}
              </h2>

              <ol className="relative ml-2 border-l border-champagne">
                {events.map((e) => (
                  <li key={e.id} className="relative pb-10 pl-8 last:pb-0 sm:pl-10">
                    <span className="absolute -left-[11px] top-1 flex h-[22px] w-[22px] items-center justify-center bg-ivoire text-laiton" aria-hidden>
                      <Rosette className="h-full w-full" strokeWidth={1.8} />
                    </span>
                    {e.time && (
                      <p className="text-3xl font-light">
                        {e.timePrefix && <span className="mr-2 text-sm text-pierre">{e.timePrefix}</span>}
                        <time dateTime={`${e.day}T${e.time}`}>{formatTime(e.time)}</time>
                      </p>
                    )}
                    <h3 className="mt-2 text-xl font-medium">{e.title}</h3>
                    {e.description && <p className="prose-body mt-2 whitespace-pre-line text-pierre">{e.description}</p>}
                    {e.location && <p className="mt-3 font-medium">{e.location}</p>}
                    {e.note && <p className="mt-1 text-sm leading-6 text-pierre">{e.note}</p>}
                    {e.imagePath && (
                      <div className="relative mt-5 aspect-[4/3] max-w-md bg-ligne">
                        <Image src={e.imagePath} alt={e.imageAlt ?? ""} fill sizes="(max-width: 768px) 80vw, 28rem" className="object-cover" />
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>
    </>
  );
}
