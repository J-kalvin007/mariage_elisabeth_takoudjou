import type { Metadata, Viewport } from "next";
import { OfflineNotice } from "@/components/errors/offline-notice";
import { poppins } from "./fonts";
import "./globals.css";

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
    <html lang="fr" className={`${poppins.variable} h-full antialiased`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        {children}
        <OfflineNotice />
      </body>
    </html>
  );
}
