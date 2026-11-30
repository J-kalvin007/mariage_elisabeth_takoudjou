import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

/** Poppins — seule famille de l'identité. Sous-ensemble latin, 5 styles (~40 Ko). */
const poppins = localFont({
  src: [
    { path: "./fonts/Poppins/web/Poppins-Light.woff2", weight: "300", style: "normal" },
    { path: "./fonts/Poppins/web/Poppins-LightItalic.woff2", weight: "300", style: "italic" },
    { path: "./fonts/Poppins/web/Poppins-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Poppins/web/Poppins-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Poppins/web/Poppins-SemiBold.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-poppins",
  display: "swap",
  fallback: ["Arial", "Helvetica", "sans-serif"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Élisabeth & Habib — Mariage religieux · 19 décembre 2026",
    template: "%s · Élisabeth & Habib",
  },
  description:
    "Les familles KOKO et TAKOUDJOU ont l'honneur de vous inviter au mariage religieux d'Élisabeth et Habib, le samedi 19 décembre 2026 à Lomé.",
  applicationName: "Élisabeth & Habib",
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "Élisabeth & Habib",
    title: "Élisabeth & Habib — Mariage religieux",
    description: "Samedi 19 décembre 2026 · 10 h 00 · Église Rencontre Prophétique Internationale, Lomé.",
  },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#121B33",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${poppins.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
