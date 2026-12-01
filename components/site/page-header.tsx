import type { ReactNode } from "react";
import { Sprig } from "@/components/brand/ornament";

/** En-tête commun des pages intérieures : surtitre, titre Light, introduction. */
export function PageHeader({ overline, title, children }: { overline: string; title: string; children?: ReactNode }) {
  return (
    <div className="relative overflow-hidden border-b border-ligne">
      <Sprig className="pointer-events-none absolute -right-10 -bottom-12 hidden h-56 w-56 text-champagne sm:block" />
      <div className="page-shell py-14 sm:py-20">
        <p className="surtitre">{overline}</p>
        <h1 className="display h-section mt-4 max-w-3xl">{title}</h1>
        {children && <div className="lead mt-5 max-w-xl">{children}</div>}
      </div>
    </div>
  );
}
