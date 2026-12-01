import localFont from "next/font/local";

/** Poppins — seule famille de l'identité. Sous-ensemble latin, 5 styles (~40 Ko). */
export const poppins = localFont({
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
