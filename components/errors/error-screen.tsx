"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { ArchOutline } from "@/components/brand/brand-defs";
import { ARCH_PATH_BBOX, MANDORLA_PATH } from "@/components/brand/geometry";
import { LogoSymbol } from "@/components/brand/logo";
import { Sprig } from "@/components/brand/ornament";
import { ERROR_CONTENT, type ErrorKind } from "@/lib/errors/content";
import "./error-screen.css";

/** Delay before returning to the home page. */
const REDIRECT_SECONDS = 5;
const LOOP_KEY = "wed-error-redirects";

/** Refuses a third automatic return within a minute (the home page itself is failing). */
function registerRedirect(): boolean {
  try {
    const now = Date.now();
    const recent = (JSON.parse(sessionStorage.getItem(LOOP_KEY) ?? "[]") as number[]).filter((t) => now - t < 60_000);
    if (recent.length >= 2) return false;
    sessionStorage.setItem(LOOP_KEY, JSON.stringify([...recent, now]));
  } catch {
    /* storage unavailable: redirect anyway */
  }
  return true;
}

function subscribeOnline(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

type Mode = "counting" | "stopped" | "blocked";

type Props = {
  kind: ErrorKind;
  /** Identifier shown to the visitor, matching the server log. */
  reference?: string;
  retry?: () => void;
};

const LINKS = [
  { href: "/invitation", label: "L’invitation" },
  { href: "/programme", label: "Le programme" },
  { href: "/lieu", label: "Le lieu" },
  { href: "/contact", label: "Contact" },
];

/**
 * Écran d'erreur « La Mandorle ». Un anneau en mandorle décompte cinq secondes
 * puis ramène à l'accueil par un chargement complet (le plus sûr après une
 * panne). Le décompte se met en pause hors ligne et peut être annulé.
 * Les liens sont des <a> volontairement : recharger l'application entière.
 */
export function ErrorScreen({ kind, reference, retry }: Props) {
  const content = ERROR_CONTENT[kind];
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
  const [mode, setMode] = useState<Mode>("counting");
  const [seconds, setSeconds] = useState(REDIRECT_SECONDS);
  const left = useRef(REDIRECT_SECONDS);
  const title = useRef<HTMLHeadingElement>(null);
  const running = mode === "counting" && online;

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      left.current -= 1;
      setSeconds(Math.max(0, left.current));
      if (left.current > 0) return;
      window.clearInterval(timer);
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload after a failure
      if (registerRedirect()) window.location.assign("/");
      else setMode("blocked");
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const code = /^\d+$/.test(kind) ? kind : null;

  return (
    <main className="err" data-kind={kind}>
      {/* Ornements en marge */}
      <Sprig className="err-sprig err-sprig-top" />
      <Sprig className="err-sprig err-sprig-bottom" />

      <div className="err-grid">
        <div className="err-visual" aria-hidden>
          <ArchOutline className="err-arch-line" />
          <div className="err-photo">
            <svg width="0" height="0" style={{ position: "absolute" }}>
              <clipPath id="clip-error" clipPathUnits="objectBoundingBox">
                <path d={ARCH_PATH_BBOX} />
              </clipPath>
            </svg>
            <div className="err-photo-clip">
              <Image src="/photos/couple-coeur.jpg" alt="" fill sizes="(max-width: 900px) 60vw, 26rem" priority className="object-cover object-[50%_45%]" />
            </div>
          </div>
          {code && <span className="err-code">{code}</span>}
        </div>

        <div className="err-body">
          <LogoSymbol tight className="err-logo" accent="var(--color-laiton)" />
          <p className="err-label">{content.label}</p>
          <h1 ref={title} tabIndex={-1} className="err-title">
            {content.title}
          </h1>
          <p className="err-text">{content.text}</p>

          <div className="err-countdown">
            <div className="err-ring" aria-hidden>
              <svg viewBox="30 28 60 64">
                <path d={MANDORLA_PATH} className="err-ring-track" />
                <path
                  d={MANDORLA_PATH}
                  pathLength={1}
                  className="err-ring-progress"
                  style={{ "--delay": `${REDIRECT_SECONDS}s`, animationPlayState: running ? "running" : "paused" } as CSSProperties}
                />
              </svg>
              <span>{mode === "counting" ? seconds : "–"}</span>
            </div>
            <div className="min-w-0">
              <p aria-live="polite" className="err-status">
                {!online
                  ? "Hors ligne : retour à l’accueil dès que la connexion revient."
                  : mode === "counting"
                    ? `Retour automatique à l’accueil au bout de ${REDIRECT_SECONDS} secondes.`
                    : mode === "stopped"
                      ? "Redirection annulée. Restez le temps qu’il vous faut."
                      : "L’accueil rencontre aussi un problème : la redirection est suspendue."}
              </p>
              {mode === "counting" && (
                <button type="button" className="link err-cancel" onClick={() => setMode("stopped")}>
                  Rester sur cette page
                </button>
              )}
            </div>
          </div>

          <div className="err-actions">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- full reload after a failure */}
            <a href="/" className="btn btn-primary">
              Retourner à l’accueil
            </a>
            {retry && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setMode("stopped");
                  retry();
                }}
              >
                Réessayer
              </button>
            )}
          </div>

          <nav aria-label="Autres rubriques" className="err-links">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} className="link">
                {l.label}
              </a>
            ))}
          </nav>

          {reference && (
            <p className="err-reference">
              Référence à communiquer en cas de besoin : <span>{reference}</span>
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
