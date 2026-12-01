import type { Metadata } from "next";
import { LogoSymbol } from "@/components/brand/logo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center px-5 py-12">
      <LogoSymbol className="h-24 w-24" accent="var(--color-laiton)" />
      <h1 className="mt-2 text-xl font-light">Administration</h1>
      <p className="mt-1 text-sm text-pierre">Accès réservé.</p>
      <LoginForm />
    </main>
  );
}
