"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { submitRsvpAction, type RsvpFormState } from "@/app/(site)/presence/actions";

type Props = {
  maxCompanions: number;
  current: { status: "attending" | "declined"; companions: number; message: string | null } | null;
  seating: boolean;
};

const INITIAL: RsvpFormState = { status: "idle" };

export function RsvpForm({ maxCompanions, current, seating }: Props) {
  const [state, action, pending] = useActionState(submitRsvpAction, INITIAL);
  const [choice, setChoice] = useState<"attending" | "declined" | null>(current?.status ?? null);
  const [companions, setCompanions] = useState(Math.min(current?.companions ?? 0, maxCompanions));

  const options = [
    { value: "attending" as const, title: "Je serai présent·e", hint: "Avec joie" },
    { value: "declined" as const, title: "Je ne pourrai pas venir", hint: "Avec regret" },
  ];

  return (
    <form action={action} className="surface p-6 sm:p-9">
      <fieldset>
        <legend className="field-label">Votre réponse</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {options.map((o) => (
            <label
              key={o.value}
              className="flex min-h-24 cursor-pointer flex-col justify-center border border-ligne bg-ivoire px-5 py-4 transition-colors has-checked:border-nuit has-checked:bg-nuit has-checked:text-ivoire has-focus-visible:outline-2 has-focus-visible:outline-laiton"
            >
              <input
                type="radio"
                name="status"
                value={o.value}
                checked={choice === o.value}
                onChange={() => setChoice(o.value)}
                className="sr-only"
                required
              />
              <span className="font-medium">{o.title}</span>
              <span className="mt-1 text-sm font-light italic opacity-80">{o.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {choice === "attending" && maxCompanions > 0 && (
        <div className="mt-6">
          <label htmlFor="companions" className="field-label">
            Personnes qui vous accompagnent
          </label>
          <select id="companions" name="companions" value={companions} onChange={(e) => setCompanions(Number(e.target.value))} className="field">
            {Array.from({ length: maxCompanions + 1 }, (_, n) => (
              <option key={n} value={n}>
                {n === 0 ? "Je viens seul·e" : `${n} accompagnant${n > 1 ? "s" : ""} (${n + 1} personnes en tout)`}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="mt-6">
        <label htmlFor="message" className="field-label">
          Un mot pour les mariés <span className="font-normal text-pierre">(facultatif)</span>
        </label>
        <textarea id="message" name="message" rows={3} maxLength={500} defaultValue={current?.message ?? ""} className="field" />
      </div>

      <button type="submit" className="btn btn-primary mt-7 w-full" disabled={pending || !choice}>
        {pending ? "Enregistrement…" : current ? "Mettre à jour ma réponse" : "Envoyer ma réponse"}
      </button>

      <div aria-live="polite">
        {state.status === "error" && <p className="field-error mt-3">{state.message}</p>}
        {state.status === "saved" && (
          <div className="mt-5 border-t border-ligne pt-5">
            <p className="font-medium text-succes">
              {state.answer === "attending" ? "Merci, votre présence est confirmée." : "Merci, votre réponse est enregistrée."}
            </p>
            {state.emailSent === true && <p className="field-hint">Un email de confirmation vient de vous être envoyé.</p>}
            {state.emailSent === false && (
              <p className="field-hint">Votre réponse est bien enregistrée, mais l’email de confirmation n’a pas pu partir.</p>
            )}
            {state.answer === "attending" && seating && (
              <Link href="/plan-de-table" className="link mt-3 inline-block text-sm font-medium">
                Choisir ma place sur le plan de table →
              </Link>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
