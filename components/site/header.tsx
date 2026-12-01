"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { NAV_LINKS } from "./nav-links";

export function Header({ names, date }: { names: string; date: string }) {
  const pathname = usePathname();
  // The menu is open only for the path it was opened on: navigating closes it.
  const [openFor, setOpenFor] = useState<string | null>(null);
  const open = openFor === pathname;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenFor(null);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-ligne bg-ivoire">
      <div className="page-shell flex h-[4.5rem] items-center justify-between gap-6">
        <Link href="/" aria-label={`${names} — accueil`} className="shrink-0">
          <Logo names={names} date={date} accent="var(--color-laiton)" className="text-[0.76rem] sm:text-[0.9rem]" />
        </Link>

        <nav aria-label="Navigation principale" className="hidden lg:block">
          <ul className="flex items-center gap-5 xl:gap-8">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={pathname === l.href ? "page" : undefined}
                  className="whitespace-nowrap border-b border-transparent py-2 text-[0.8rem] tracking-[0.02em] transition-colors hover:border-champagne aria-[current=page]:border-laiton aria-[current=page]:font-medium"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <button
          type="button"
          className="-mr-2 flex h-11 items-center gap-3 px-2 text-[0.72rem] font-medium uppercase tracking-[0.24em] lg:hidden"
          aria-expanded={open}
          aria-controls="menu-mobile"
          onClick={() => setOpenFor(open ? null : pathname)}
        >
          {open ? "Fermer" : "Menu"}
          <span aria-hidden className="relative block h-2.5 w-6">
            <span className={`absolute left-0 h-px w-6 bg-nuit transition-transform ${open ? "top-1 rotate-45" : "top-0"}`} />
            <span className={`absolute left-0 h-px w-6 bg-nuit transition-transform ${open ? "top-1 -rotate-45" : "top-2.5"}`} />
          </span>
        </button>
      </div>

      {open && (
        <nav
          id="menu-mobile"
          aria-label="Navigation principale"
          className="absolute inset-x-0 top-full h-[calc(100dvh-4.5rem)] overflow-y-auto bg-ivoire lg:hidden"
        >
          <ul className="page-shell flex flex-col py-4">
            {[{ href: "/", label: "Accueil" }, ...NAV_LINKS].map((l) => (
              <li key={l.href} className="border-b border-ligne">
                <Link
                  href={l.href}
                  onClick={() => setOpenFor(null)}
                  aria-current={pathname === l.href ? "page" : undefined}
                  className="flex min-h-14 items-center justify-between text-xl font-light aria-[current=page]:text-laiton"
                >
                  {l.label}
                  <span aria-hidden className="text-champagne">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
