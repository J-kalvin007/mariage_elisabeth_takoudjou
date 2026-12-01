"use client";

import { BoundaryScreen } from "@/components/errors/boundary-screen";
import { poppins } from "./fonts";
import "./globals.css";

/** Last resort: the root layout itself failed, so the document is rebuilt. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="fr" className={poppins.variable}>
      <body className="flex min-h-dvh flex-col">
        <title>Un problème est survenu</title>
        <BoundaryScreen error={error} retry={retry} />
      </body>
    </html>
  );
}
