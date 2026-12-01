"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

const ITEMS = [
  { href: "/admin", label: "Tableau de bord" },
  { href: "/admin/invites", label: "Invités" },
  { href: "/admin/tables", label: "Tables" },
  { href: "/admin/programme", label: "Programme" },
  { href: "/admin/galerie", label: "Galerie" },
  { href: "/admin/evenement", label: "Événement" },
  { href: "/admin/erreurs", label: "Erreurs" },
  { href: "/admin/journal", label: "Journal" },
];

function Links({ pathname }: { pathname: string | null }) {
  return (
    <ul className="page-shell flex gap-1 overflow-x-auto">
      {ITEMS.map((i) => {
        const active = pathname !== null && (i.href === "/admin" ? pathname === i.href : pathname.startsWith(i.href));
        return (
          <li key={i.href}>
            <Link
              href={i.href}
              aria-current={active ? "page" : undefined}
              className="block whitespace-nowrap border-b-2 border-transparent px-3 py-3 text-sm aria-[current=page]:border-laiton aria-[current=page]:font-medium"
            >
              {i.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ActiveLinks() {
  return <Links pathname={usePathname()} />;
}

export function AdminNav() {
  return (
    <nav aria-label="Administration" className="border-b border-ligne bg-porcelaine">
      {/* usePathname suspends while prerendering dynamic segments. */}
      <Suspense fallback={<Links pathname={null} />}>
        <ActiveLinks />
      </Suspense>
    </nav>
  );
}
