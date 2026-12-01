import type { Metadata } from "next";
import { Suspense } from "react";
import { ErrorScreen } from "@/components/errors/error-screen";
import { isErrorKind } from "@/lib/errors/content";

export const metadata: Metadata = { title: "Un problème est survenu", robots: { index: false } };

/** Destination of HTTP errors raised outside pages (downloads, links, API). */
export default function ErrorByCodePage({ searchParams }: PageProps<"/erreur">) {
  return (
    <Suspense fallback={null}>
      <Screen searchParams={searchParams} />
    </Suspense>
  );
}

async function Screen({ searchParams }: { searchParams: PageProps<"/erreur">["searchParams"] }) {
  const { code } = await searchParams;
  return <ErrorScreen kind={isErrorKind(code) ? code : "500"} />;
}
