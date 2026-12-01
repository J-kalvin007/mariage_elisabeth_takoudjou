import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/site/page-header";
import { SeatingPlan } from "@/components/site/seating-plan";
import { getEventSettings } from "@/lib/server/content";
import { currentGuest } from "@/lib/server/guest-session";
import { getRsvp } from "@/lib/server/guests";
import { getSeatingPlan } from "@/lib/server/seating";

export const metadata: Metadata = {
  title: "Plan de table",
  description: "Découvrez la salle de réception et retrouvez votre place.",
};

export default async function PlanDeTablePage() {
  const s = await getEventSettings();
  return (
    <>
      <PageHeader overline="La réception" title="Plan de table">
        <p>Explorez la salle, table après table.</p>
        {s.seatingMode !== "hidden" && s.seatingIsExample && (
          <p className="mt-3 inline-block border border-champagne px-3 py-1 text-sm text-laiton">
            Disposition d’exemple — le plan définitif sera publié ultérieurement.
          </p>
        )}
      </PageHeader>
      <div className="page-shell section">
        {s.seatingMode === "hidden" ? (
          <p className="lead">Le plan de table sera publié ultérieurement.</p>
        ) : (
          <Suspense fallback={<div className="surface min-h-[46rem] animate-pulse lg:min-h-[38rem]" aria-label="Chargement du plan" />}>
            <Plan mode={s.seatingMode} />
          </Suspense>
        )}
      </div>
    </>
  );
}

async function Plan({ mode }: { mode: "free" | "assigned" }) {
  const guest = await currentGuest();
  const [tables, rsvp] = await Promise.all([getSeatingPlan(guest?.id ?? null), guest ? getRsvp(guest.id) : null]);
  if (tables.length === 0) return <p className="lead">Le plan de table sera publié ultérieurement.</p>;

  const attending = rsvp?.status === "attending";
  const readOnlyReason = mode === "assigned" ? "assigned" : !guest ? "anonymous" : !attending ? "rsvp" : null;
  const partySize = readOnlyReason ? 0 : 1 + (rsvp?.companions ?? 0);
  return <SeatingPlan tables={tables} partySize={partySize} readOnlyReason={readOnlyReason} />;
}
