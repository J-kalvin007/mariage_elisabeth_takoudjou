import type { Metadata } from "next";
import { archClip, ArchOutline } from "@/components/brand/brand-defs";
import { PageHeader } from "@/components/site/page-header";
import { COLORS, PALETTE } from "@/lib/content/brand";
import { getEventSettings } from "@/lib/server/content";

export const metadata: Metadata = {
  title: "Les couleurs",
  description: "La palette du mariage d'Élisabeth et Habib et les consignes vestimentaires.",
};

/** Couleurs proposées aux invités (les autres servent à l'identité imprimée). */
const WEAR = ["ceremonie", "nuit", "champagne", "rose", "ivoire"] as const;
const DARK = new Set(["nuit", "ceremonie", "laiton", "pierre"]);

function mix(hex: string, other: string, ratio: number): string {
  const part = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(part(hex, i) * (1 - ratio) + part(other, i) * ratio).toString(16).padStart(2, "0")).join("")}`;
}

export default async function CouleursPage() {
  const s = await getEventSettings();
  const wear = WEAR.map((token) => PALETTE.find((c) => c.token === token)!);
  return (
    <>
      <PageHeader overline="La palette" title="Les couleurs de la fête">
        <p>La nuit, l’ivoire, le champagne et une touche de rose : les teintes qui habillent la célébration.</p>
      </PageHeader>

      <section className="page-shell section">
        <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
          {wear.map((c, i) => (
            <li key={c.token} className={`reveal ${i % 2 ? "lg:translate-y-10" : ""} ${i === wear.length - 1 ? "col-span-2 mx-auto w-1/2 sm:col-span-1 sm:w-full" : ""}`}>
              <div className="relative aspect-[3/5]">
                {c.token === "ivoire" && <ArchOutline className="absolute inset-0 z-10 h-full w-full overflow-visible text-champagne" />}
                <div className="absolute inset-0" style={{ ...archClip, backgroundColor: c.hex }}>
                  <div className="absolute inset-x-0 bottom-0 flex h-1/4">
                    {[0.2, 0.45, 0.7].map((r) => (
                      <span key={r} className="flex-1" style={{ backgroundColor: mix(c.hex, DARK.has(c.token) ? "#FCFAF5" : "#80612C", r * 0.7) }} />
                    ))}
                  </div>
                </div>
              </div>
              <h2 className="mt-4 text-lg font-medium">{c.name}</h2>
              <p className="text-sm tabular-nums text-pierre">{c.hex}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="on-dark bg-nuit text-ivoire">
        <div className="page-shell section max-w-3xl">
          <p className="surtitre">Tenue</p>
          <h2 className="display h-section mt-3">Comment vous habiller</h2>
          {s.dressCode ? (
            <p className="mt-6 whitespace-pre-line font-light leading-8 text-ivoire/90">{s.dressCode}</p>
          ) : (
            <p className="mt-6 font-light leading-8 text-ivoire/90">
              Les consignes vestimentaires seront précisées prochainement. Les teintes ci-dessus peuvent déjà vous inspirer.
            </p>
          )}
          <ul className="mt-10 flex gap-3" aria-hidden>
            {wear.map((c) => (
              <li key={c.token} className="h-12 w-12 rounded-full border border-ivoire/30" style={{ backgroundColor: c.hex === COLORS.nuit ? "#1b2748" : c.hex }} />
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
