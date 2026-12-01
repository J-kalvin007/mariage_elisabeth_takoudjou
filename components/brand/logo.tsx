import type { CSSProperties } from "react";
import { CIRCLES, MANDORLA_PATH, MONOGRAM_PATH, SYMBOL_VIEWBOX } from "./geometry";

type SymbolProps = {
  className?: string;
  style?: CSSProperties;
  /** Hides the two outer circles (small sizes ≤ 24 px). */
  compact?: boolean;
  title?: string;
  /** Accent colour of the mandorla outline; defaults to currentColor. */
  accent?: string;
  /** Cropped to the circles with heavier strokes, for horizontal lockups. */
  tight?: boolean;
};

/** Symbole « La Mandorle » : deux cercles, leur intersection, le monogramme. */
export function LogoSymbol({ className, style, compact = false, title, accent, tight = false }: SymbolProps) {
  const w = tight ? 1.6 : 1;
  return (
    <svg
      viewBox={compact ? "38 30 44 60" : tight ? "13 28 94 64" : SYMBOL_VIEWBOX}
      className={className}
      style={style}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      fill="none"
      stroke="currentColor"
      strokeLinecap="square"
    >
      {!compact &&
        CIRCLES.map((c) => <circle key={c.cx} cx={c.cx} cy={c.cy} r={c.r} strokeWidth={0.9 * w} opacity={0.6} />)}
      <path d={MANDORLA_PATH} strokeWidth={compact ? 2.2 : 1.3 * w} stroke={accent ?? "currentColor"} />
      <path d={MONOGRAM_PATH} strokeWidth={compact ? 2.4 : 1.5 * w} />
    </svg>
  );
}

type LogoProps = {
  names: string;
  date: string;
  orientation?: "horizontal" | "vertical";
  className?: string;
  accent?: string;
};

/**
 * Logo complet : symbole + filet + logotype (Poppins Light, capitales espacées)
 * + date (Poppins Medium). Le logotype est composé en texte réel.
 */
export function Logo({ names, date, orientation = "horizontal", className = "", accent }: LogoProps) {
  if (orientation === "vertical") {
    return (
      <div className={`flex flex-col items-center text-center ${className}`}>
        <LogoSymbol className="h-[4.5em] w-[4.5em]" accent={accent} />
        <span className="mt-[0.9em] text-[1.05em] font-light uppercase tracking-[0.32em]">{names}</span>
        <span className="mt-[0.5em] text-[0.62em] font-medium tracking-[0.36em]">{date}</span>
      </div>
    );
  }
  return (
    <div className={`flex items-center gap-[0.75em] ${className}`}>
      <LogoSymbol tight className="h-[2.5em] w-[3.7em] shrink-0" accent={accent} />
      <span aria-hidden className="h-[2.1em] w-px bg-current opacity-35" />
      <span className="flex flex-col leading-none">
        <span className="text-[0.95em] font-light uppercase tracking-[0.28em]">{names}</span>
        <span className="mt-[0.55em] text-[0.58em] font-medium tracking-[0.34em] opacity-80">{date}</span>
      </span>
    </div>
  );
}
