import Link from "next/link";
import { LogoSymbol } from "@/components/brand/logo";
import { coupleNames, formatLongDate } from "@/lib/format";
import type { EventSettings } from "@/lib/validation/event";
import { NAV_LINKS } from "./nav-links";

export function Footer({ settings: s }: { settings: EventSettings }) {
  return (
    <footer className="on-dark mt-auto bg-nuit text-ivoire">
      <div className="page-shell flex flex-col items-center gap-8 py-14 text-center">
        <LogoSymbol className="h-20 w-20" accent="var(--color-champagne)" />
        <div>
          <p className="text-2xl font-light">{coupleNames(s)}</p>
          <p className="mt-1 text-sm text-ivoire/75">
            {formatLongDate(s.date)} · {s.venueCity}
          </p>
        </div>
        <ul className="flex max-w-2xl flex-wrap justify-center gap-x-6 gap-y-3 text-[0.8rem] text-ivoire/85">
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="link">
                {l.label}
              </Link>
            </li>
          ))}
          <li>
            <Link href="/confidentialite" className="link">
              Confidentialité
            </Link>
          </li>
        </ul>
        <p className="text-sm font-light italic text-champagne">{s.blessing}</p>
      </div>
    </footer>
  );
}
