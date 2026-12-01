import type { Metadata } from "next";
import { ErrorScreen } from "@/components/errors/error-screen";

export const metadata: Metadata = { title: "Page introuvable" };

/** Unknown address, or notFound() thrown by a page. */
export default function NotFound() {
  return <ErrorScreen kind="404" />;
}
