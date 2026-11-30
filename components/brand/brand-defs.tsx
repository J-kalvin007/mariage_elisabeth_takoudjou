import { ARCH_PATH_BBOX, MANDORLA_PATH_BBOX } from "./geometry";

/**
 * Définitions SVG partagées (formes de découpe des photos).
 * Rendu une seule fois par page, référencé via clip-path: url(#clip-arch).
 */
export function BrandDefs() {
  return (
    <svg width="0" height="0" aria-hidden style={{ position: "absolute" }} focusable="false">
      <defs>
        <clipPath id="clip-arch" clipPathUnits="objectBoundingBox">
          <path d={ARCH_PATH_BBOX} />
        </clipPath>
        <clipPath id="clip-mandorla" clipPathUnits="objectBoundingBox">
          <path d={MANDORLA_PATH_BBOX} />
        </clipPath>
      </defs>
    </svg>
  );
}

export const archClip = { clipPath: "url(#clip-arch)", WebkitClipPath: "url(#clip-arch)" } as const;
export const mandorlaClip = { clipPath: "url(#clip-mandorla)", WebkitClipPath: "url(#clip-mandorla)" } as const;

/** Contour d'arche (filet champagne) à superposer autour d'une photo. */
export function ArchOutline({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1 1" preserveAspectRatio="none" className={className} aria-hidden fill="none">
      <path d={ARCH_PATH_BBOX} stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
