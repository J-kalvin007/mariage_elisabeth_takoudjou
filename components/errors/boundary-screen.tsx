"use client";

import { useEffect } from "react";
import { classifyError } from "@/lib/errors/content";
import { reportClientError } from "@/lib/errors/report-client";
import { ErrorScreen } from "./error-screen";

type Props = { error: unknown; retry: () => void };

/** Shared by app/error.tsx and app/global-error.tsx: classify, report, present. */
export function BoundaryScreen({ error, retry }: Props) {
  const e = error as { message?: string; stack?: string; digest?: string } | null;
  const kind = classifyError(error);

  useEffect(() => {
    // Server errors are already recorded by instrumentation.ts (same digest).
    if (!e?.digest) reportClientError("boundary", e?.message ?? String(error), { stack: e?.stack });
  }, [error, e]);

  return <ErrorScreen kind={kind} reference={e?.digest} retry={retry} />;
}
