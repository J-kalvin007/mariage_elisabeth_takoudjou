"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { LogoSymbol } from "@/components/brand/logo";
import { Sprig } from "@/components/brand/ornament";

/**
 * Ouverture « Les deux moitiés » : la photo où leurs mains forment un cœur est
 * scindée le long d'un tracé qui passe entre les deux visages puis au creux du
 * cœur. Les moitiés entrent en noir et blanc, se rejoignent, la couleur revient.
 *
 * Toute la chronologie est en CSS (voir intro.css) : sans JavaScript, le voile
 * disparaît tout seul. Le script n'ajoute que « Passer », Échap et la mémoire.
 */
function markSeen() {
  document.documentElement.dataset.intro = "seen";
}

function Half({ side }: { side: "left" | "right" }) {
  return (
    <div className={`intro-half intro-half-${side}`}>
      <Image src="/photos/couple-coeur-nb.jpg" alt="" fill sizes="(max-width: 640px) 92vw, 480px" loading="eager" className="object-cover" />
      <Image src="/photos/couple-coeur.jpg" alt="" fill sizes="(max-width: 640px) 92vw, 480px" loading="eager" className="intro-color object-cover" />
    </div>
  );
}

export function Intro({ names, date }: { names: string; date: string }) {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        markSeen();
        setDone(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      // Leaving the home page: never replay during this session.
      markSeen();
    };
  }, []);

  if (done) return null;

  return (
    <div
      className="intro"
      onAnimationEnd={(e) => {
        if (e.animationName === "intro-leave") {
          markSeen();
          setDone(true);
        }
      }}
    >
      <div className="intro-stage">
        <div className="intro-frame" aria-hidden>
          <Half side="left" />
          <Half side="right" />
        </div>
        <Sprig animated className="intro-sprig intro-sprig-left" />
        <Sprig animated className="intro-sprig intro-sprig-right" />
        <div className="intro-signature">
          <LogoSymbol className="h-20 w-20" accent="var(--color-laiton)" />
          <p className="mt-1 text-xl font-light uppercase tracking-[0.3em]">{names}</p>
          <p className="mt-1 text-[0.7rem] font-medium tracking-[0.36em] text-laiton">{date}</p>
        </div>
      </div>
      <button
        type="button"
        className="intro-skip"
        onClick={() => {
          markSeen();
          setDone(true);
        }}
      >
        Passer <span aria-hidden>→</span>
      </button>
    </div>
  );
}
