"use client";

import { BoundaryScreen } from "@/components/errors/boundary-screen";

/** Any rendering or data error below the root layout (server or browser). */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  return <BoundaryScreen error={error} retry={retry} />;
}
