import type { Metadata } from "next";
import Image from "next/image";
import { LogoSymbol } from "@/components/brand/logo";
import { Sprig } from "@/components/brand/ornament";
import { dateParts, formatTime } from "@/lib/format";
import { getEventSettings } from "@/lib/server/content";

export const metadata: Metadata = {
  title: "Visuel de partage",
  robots: { index: false, follow: false },
};

/** Composition 1200 × 630 de la miniature Open Graph (capturée par poster:render). */
export default async function SharePage() {
  const s = await getEventSettings();
  const d = dateParts(s.date);
  return (
    <main className="relative flex h-[630px] w-[1200px] overflow-hidden bg-nuit text-ivoire">
      <div className="relative h-full w-[500px] shrink-0">
        <Image src="/photos/couple-soiree.jpg" alt="" fill unoptimized priority className="object-cover object-[50%_25%]" />
      </div>
      <Sprig className="absolute -right-8 -bottom-10 h-72 w-72 text-champagne/60" />
      <div className="flex flex-1 flex-col justify-center pl-20 pr-14">
        <LogoSymbol className="-ml-5 h-32 w-32" accent="#D4BC8E" />
        <p className="mt-3 text-[20px] font-medium uppercase tracking-[0.34em] text-champagne">{s.ceremonyTitle}</p>
        <p className="mt-5 text-[74px] font-light leading-[1.08] tracking-[-0.02em]">
          {s.brideFirstName}
          <br />& {s.groomFirstName}
        </p>
        <p className="mt-8 text-[27px]">
          {d.weekday} {d.day} {d.month.toLowerCase()} {d.year} · {formatTime(s.time)}
        </p>
        <p className="mt-2 text-[20px] font-light text-ivoire/80">{s.venueCity}</p>
      </div>
    </main>
  );
}
