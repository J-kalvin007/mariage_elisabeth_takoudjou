"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { LogoSymbol } from "@/components/brand/logo";

type Stage = "closed" | "opening" | "open";

const QUERY = "(prefers-reduced-motion: reduce)";
function subscribeMotion(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** Durée totale de l'ouverture (rabat puis sortie de la carte). */
const OPENING_MS = 1500;

/**
 * Enveloppe d'invitation. `children` est la carte (l'affiche officielle),
 * rendue côté serveur et révélée à la fin de l'animation.
 */
export function Envelope({ names, date, children }: { names: string; date: string; children: ReactNode }) {
  const [stage, setStage] = useState<Stage>("closed");
  const reducedMotion = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
  const cardRef = useRef<HTMLDivElement>(null);
  const shown: Stage = reducedMotion ? "open" : stage;

  useEffect(() => {
    if (stage !== "opening") return;
    const timer = window.setTimeout(() => setStage("open"), OPENING_MS);
    return () => window.clearTimeout(timer);
  }, [stage]);

  useEffect(() => {
    if (stage === "open") cardRef.current?.focus({ preventScroll: true });
  }, [stage]);

  if (shown === "open") {
    return (
      <div className="mx-auto w-full max-w-[34rem]">
        <div ref={cardRef} tabIndex={-1} className="envelope-card-in border border-ligne shadow-[0_24px_48px_-32px_rgba(18,27,51,0.45)]">
          {children}
        </div>
        {!reducedMotion && (
          <button type="button" className="link mx-auto mt-4 block text-sm text-pierre" onClick={() => setStage("closed")}>
            Refermer l’enveloppe
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[34rem]">
      <button
        type="button"
        className={`envelope ${shown === "opening" ? "is-opening" : ""}`}
        onClick={() => setStage("opening")}
        disabled={shown === "opening"}
        aria-label={`Ouvrir l’invitation de ${names}`}
      >
        <span className="envelope-back" aria-hidden />
        <span className="envelope-letter" aria-hidden>
          <LogoSymbol className="h-[26%] w-auto text-nuit" accent="var(--color-laiton)" />
          <span className="envelope-letter-names">{names}</span>
          <span className="envelope-letter-date">{date}</span>
        </span>
        <span className="envelope-pocket" aria-hidden>
          <svg viewBox="0 0 100 68" preserveAspectRatio="none">
            <path d="M0 0L50 40L0 68Z" fill="#1b2748" />
            <path d="M100 0L50 40L100 68Z" fill="#1b2748" />
            <path d="M0 68L50 32L100 68Z" fill="#22305a" />
            <path d="M0 68L50 32L100 68" fill="none" stroke="#d4bc8e" strokeWidth="1" vectorEffect="non-scaling-stroke" opacity="0.5" />
          </svg>
        </span>
        <span className="envelope-flap" aria-hidden>
          <svg viewBox="0 0 100 44" preserveAspectRatio="none">
            {/* Rabat en demi-mandorle */}
            <path d="M0 0H100C82 16 66 34 50 44C34 34 18 16 0 0Z" fill="#24355f" />
            <path d="M0 0C18 16 34 34 50 44C66 34 82 16 100 0" fill="none" stroke="#d4bc8e" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          </svg>
        </span>
        <span className="envelope-seal" aria-hidden>
          <LogoSymbol compact className="h-[62%] w-auto text-ivoire" accent="var(--color-champagne)" />
        </span>
      </button>
      <p className="mt-5 text-center text-sm text-pierre" aria-live="polite">
        {shown === "opening" ? "Ouverture…" : "Touchez l’enveloppe pour découvrir l’invitation."}
      </p>
    </div>
  );
}
