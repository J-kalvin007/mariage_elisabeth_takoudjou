"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { requestInvitationAction, type InvitationState } from "@/app/(site)/invitation/actions";

const INITIAL: InvitationState = { status: "idle" };

export function InvitationForm() {
  const [state, action, pending] = useActionState(requestInvitationAction, INITIAL);
  const [again, setAgain] = useState<InvitationState | null>(null);
  const startedAt = useRef<HTMLInputElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const showSuccess = state.status === "sent" && again !== state;

  useEffect(() => {
    if (startedAt.current) startedAt.current.value = String(Date.now());
  }, [showSuccess]);

  useEffect(() => {
    if (showSuccess) successRef.current?.focus();
  }, [showSuccess]);

  if (showSuccess && state.status === "sent") {
    return (
      <div ref={successRef} tabIndex={-1} role="status" className="surface p-6 sm:p-8">
        <p className="surtitre">Invitation envoyée</p>
        <p className="mt-3 text-lg font-light leading-8">
          Elle part à l’adresse <span className="font-medium break-all">{state.email}</span>, avec le PDF en pièce jointe et
          votre lien personnel pour répondre.
        </p>
        <p className="mt-3 text-sm leading-6 text-pierre">
          Rien reçu d’ici quelques minutes ? Regardez dans les courriers indésirables.{" "}
          <strong className="font-medium text-nuit">Votre présence n’est pas encore confirmée</strong> : utilisez le lien reçu
          par email.
        </p>
        <div className="mt-6 flex flex-col gap-3 xs:flex-row">
          <a className="btn btn-primary" href={`/api/invitation/pdf?t=${encodeURIComponent(state.downloadToken)}`}>
            Télécharger le PDF
          </a>
          <button type="button" className="btn btn-secondary" onClick={() => setAgain(state)}>
            Une autre adresse
          </button>
        </div>
      </div>
    );
  }

  const errors = state.status === "invalid" ? state.errors : {};
  const values = state.status === "idle" || state.status === "sent" ? { email: "", name: "" } : state.values;

  return (
    <form action={action} noValidate className="surface p-6 sm:p-8" key={state.status === "sent" ? "new" : "form"}>
      <div>
        <label htmlFor="email" className="field-label">
          Adresse email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          maxLength={254}
          defaultValue={values.email}
          className="field"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "email-error" : "email-hint"}
        />
        {errors.email ? (
          <p id="email-error" className="field-error">
            {errors.email}
          </p>
        ) : (
          <p id="email-hint" className="field-hint">
            Pour vous envoyer l’invitation et votre lien de réponse.
          </p>
        )}
      </div>
      <div className="mt-5">
        <label htmlFor="name" className="field-label">
          Votre nom <span className="font-normal text-pierre">(facultatif)</span>
        </label>
        <input id="name" name="name" type="text" autoComplete="name" maxLength={80} defaultValue={values.name} className="field" />
        {errors.name && <p className="field-error">{errors.name}</p>}
      </div>

      {/* Honeypot: invisible to people, tempting for bots. */}
      <div className="absolute -left-[9999px]" aria-hidden>
        <label htmlFor="website">Ne pas remplir</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <input ref={startedAt} type="hidden" name="startedAt" />

      <button type="submit" className="btn btn-primary mt-6 w-full" disabled={pending}>
        {pending ? "Envoi en cours…" : "Recevoir l’invitation"}
      </button>

      <div role="alert">
        {errors.form && <p className="field-error mt-3">{errors.form}</p>}
        {state.status === "failed" && (
          <p className="field-error mt-3">
            L’email n’a pas pu être envoyé. Votre demande est enregistrée : réessayez dans quelques minutes.
          </p>
        )}
        {state.status === "rate_limited" && (
          <p className="field-error mt-3">
            Trop de demandes. Réessayez dans {state.minutes > 90 ? `${Math.ceil(state.minutes / 60)} heures` : `${state.minutes} minutes`}.
          </p>
        )}
      </div>

      <p className="field-hint mt-4">
        Votre adresse sert uniquement à l’organisation du mariage.{" "}
        <Link href="/confidentialite" className="link">
          En savoir plus
        </Link>
        .
      </p>
    </form>
  );
}
