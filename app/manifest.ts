import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Élisabeth & Habib — Mariage",
    short_name: "É & H",
    lang: "fr",
    start_url: "/",
    display: "standalone",
    background_color: "#F6F1E7",
    theme_color: "#121B33",
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
