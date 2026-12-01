"use client";

import Image from "next/image";
import { useRef, useState, type PointerEvent } from "react";

type Photo = { id: string; src: string; alt: string; width: number; height: number; featured: boolean; credit: string | null };

/** Galerie : grille éditoriale + visionneuse plein écran (clavier, balayage). */
export function Gallery({ photos }: { photos: Photo[] }) {
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const swipeStart = useRef<number | null>(null);

  const open = (i: number) => {
    setIndex(i);
    dialog.current?.showModal();
  };
  const step = (delta: number) => setIndex((i) => (i + delta + photos.length) % photos.length);

  const onPointerDown = (e: PointerEvent) => {
    swipeStart.current = e.clientX;
  };
  const onPointerUp = (e: PointerEvent) => {
    if (swipeStart.current === null) return;
    const delta = e.clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(delta) > 50) step(delta < 0 ? 1 : -1);
  };

  const current = photos[index];

  return (
    <>
      <ul className="columns-1 gap-5 sm:columns-2 lg:columns-3">
        {photos.map((p, i) => (
          <li key={p.id} className="reveal mb-5 break-inside-avoid">
            <button type="button" onClick={() => open(i)} className="group block w-full overflow-hidden bg-ligne text-left">
              <Image
                src={p.src}
                alt={p.alt}
                width={p.width}
                height={p.height}
                sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 24rem"
                loading={i < 2 ? "eager" : "lazy"}
                className="h-auto w-full transition-transform duration-500 group-hover:scale-[1.015] group-focus-visible:scale-[1.015]"
              />
              <span className="sr-only">Agrandir</span>
            </button>
            {p.credit && <p className="mt-1 text-xs text-pierre">{p.credit}</p>}
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        aria-label="Photographie en grand format"
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-nuit p-0 text-ivoire backdrop:bg-nuit"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
      >
        {current && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between px-4 py-3">
              <p className="text-sm tabular-nums" aria-live="polite">
                {index + 1} / {photos.length}
              </p>
              <button type="button" autoFocus onClick={() => dialog.current?.close()} className="min-h-11 px-3 text-xs font-medium uppercase tracking-[0.24em]">
                Fermer
              </button>
            </div>
            <div className="relative min-h-0 flex-1 touch-pan-y select-none" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
              <Image key={current.id} src={current.src} alt={current.alt} fill sizes="100vw" quality={85} className="object-contain" draggable={false} />
            </div>
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <button type="button" onClick={() => step(-1)} className="min-h-12 min-w-12 text-2xl" aria-label="Photo précédente">
                ←
              </button>
              <p className="text-center text-sm font-light text-ivoire/80">{current.alt}</p>
              <button type="button" onClick={() => step(1)} className="min-h-12 min-w-12 text-2xl" aria-label="Photo suivante">
                →
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
