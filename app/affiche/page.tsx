import type { Metadata } from "next";
import { BrandDefs } from "@/components/brand/brand-defs";
import { Poster } from "@/components/poster/poster";
import { getEventSettings } from "@/lib/server/content";

export const metadata: Metadata = {
  title: "Affiche officielle",
  robots: { index: false, follow: false },
};

/**
 * Affiche officielle à pleine largeur. Source du rendu PNG / PDF
 * (`npm run poster:render`). Pas d'en-tête ni de pied de page.
 */
export default async function AffichePage() {
  const settings = await getEventSettings();
  return (
    <main className="min-h-dvh bg-nuit">
      <BrandDefs />
      <div className="mx-auto w-full max-w-[1080px]">
        <Poster settings={settings} print priority />
      </div>
    </main>
  );
}
