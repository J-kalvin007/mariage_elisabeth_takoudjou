import Link from "next/link";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/nav";
import { LogoSymbol } from "@/components/brand/logo";
import { requireAdmin } from "@/lib/server/auth/session";
import { logoutAction } from "../actions";

async function Account() {
  const admin = await requireAdmin();
  return (
    <div className="flex items-center gap-4 text-sm">
      <span className="hidden text-ivoire/75 sm:inline">{admin.email}</span>
      <form action={logoutAction} className="flex gap-4">
        <button type="submit" name="scope" value="current" className="link">
          Déconnexion
        </button>
        <button type="submit" name="scope" value="all" className="link hidden md:inline">
          Tout déconnecter
        </button>
      </form>
    </div>
  );
}

export default function ProtectedLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <header className="bg-nuit text-ivoire">
        <div className="page-shell flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 text-sm font-light uppercase tracking-[0.2em]">
            <LogoSymbol tight className="h-8 w-12" accent="var(--color-champagne)" />
            Admin
          </Link>
          <Suspense fallback={null}>
            <Account />
          </Suspense>
        </div>
      </header>
      <AdminNav />
      <main className="page-shell flex-1 py-8 sm:py-10">
        <Suspense fallback={<p className="text-pierre">Chargement…</p>}>{children}</Suspense>
      </main>
    </>
  );
}
