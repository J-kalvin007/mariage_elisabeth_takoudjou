"use server";

import { requestInvitation } from "@/lib/server/guests";
import { clientIp } from "@/lib/server/request";
import { fieldErrors, invitationRequestSchema, type FieldErrors } from "@/lib/validation/forms";

export type InvitationState =
  | { status: "idle" }
  | { status: "invalid"; errors: FieldErrors; values: { email: string; name: string } }
  | { status: "sent"; email: string; downloadToken: string }
  | { status: "failed"; values: { email: string; name: string } }
  | { status: "rate_limited"; minutes: number; values: { email: string; name: string } };

/** Minimum human delay between rendering the form and submitting it. */
const MIN_FILL_MS = 1500;

export async function requestInvitationAction(_previous: InvitationState, formData: FormData): Promise<InvitationState> {
  const values = { email: String(formData.get("email") ?? ""), name: String(formData.get("name") ?? "") };
  const parsed = invitationRequestSchema.safeParse({
    email: values.email,
    name: values.name,
    website: String(formData.get("website") ?? ""),
    startedAt: formData.get("startedAt"),
  });

  if (!parsed.success) {
    const errors = fieldErrors(parsed.error);
    if (errors.website || errors.startedAt) errors.form = "Envoi impossible. Rechargez la page puis réessayez.";
    return { status: "invalid", errors, values };
  }
  if (Date.now() - parsed.data.startedAt < MIN_FILL_MS) {
    return { status: "invalid", errors: { form: "Envoi trop rapide. Patientez un instant puis réessayez." }, values };
  }

  try {
    const outcome = await requestInvitation({ email: parsed.data.email, name: parsed.data.name, ip: await clientIp() });
    switch (outcome.status) {
      case "sent":
      case "recently_sent":
        // Same answer for new and known addresses (no enumeration).
        return { status: "sent", email: parsed.data.email, downloadToken: outcome.downloadToken };
      case "rate_limited":
        return { status: "rate_limited", minutes: Math.max(1, Math.ceil(outcome.retryAfterSeconds / 60)), values };
      default:
        return { status: "failed", values };
    }
  } catch (error) {
    // No personal data in logs.
    console.error("invitation request failed:", error instanceof Error ? error.name : "unknown");
    return { status: "failed", values };
  }
}
