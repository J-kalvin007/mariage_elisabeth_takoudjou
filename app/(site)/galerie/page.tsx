import type { Metadata } from "next";
import { Gallery } from "@/components/site/gallery";
import { PageHeader } from "@/components/site/page-header";
import { getPhotos } from "@/lib/server/content";

export const metadata: Metadata = {
  title: "Galerie",
  description: "Les photographies d'Élisabeth et Habib.",
};

export default async function GaleriePage() {
  const photos = await getPhotos();
  return (
    <>
      <PageHeader overline="Eux deux" title="La galerie">
        <p>Quelques instants saisis à Lomé. Touchez une photographie pour l’agrandir.</p>
      </PageHeader>
      <div className="page-shell section">
        {photos.length ? <Gallery photos={photos} /> : <p className="lead">Les photographies arrivent bientôt.</p>}
      </div>
    </>
  );
}
