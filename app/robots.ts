import type { MetadataRoute } from "next";

/**
 * Site privé d'un événement familial : le lien se partage, il n'a pas vocation
 * à être référencé. Les robots d'aperçu (WhatsApp, réseaux) lisent tout de
 * même les métadonnées Open Graph.
 */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
