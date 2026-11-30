import type { CSSProperties } from "react";

/**
 * Ornements botaniques au trait. Chaque feuille est une petite mandorle,
 * chaque fleur une rosace de mandorles : l'ornement dérive du logo.
 * Règles : jamais sous un texte, toujours coupé par un bord ou en marge.
 */

function leafPath(length: number): string {
  const l = length;
  return `M0 0C${l * 0.3} ${-l * 0.3} ${l * 0.72} ${-l * 0.24} ${l} 0C${l * 0.72} ${l * 0.24} ${l * 0.3} ${l * 0.3} 0 0Z`;
}

/** Point and tangent angle on the stem cubic Bézier. */
function onStem(t: number) {
  const p0 = [14, 196], p1 = [58, 150], p2 = [112, 104], p3 = [184, 16];
  const mt = 1 - t;
  const x = mt ** 3 * p0[0] + 3 * mt ** 2 * t * p1[0] + 3 * mt * t ** 2 * p2[0] + t ** 3 * p3[0];
  const y = mt ** 3 * p0[1] + 3 * mt ** 2 * t * p1[1] + 3 * mt * t ** 2 * p2[1] + t ** 3 * p3[1];
  const dx = 3 * mt ** 2 * (p1[0] - p0[0]) + 6 * mt * t * (p2[0] - p1[0]) + 3 * t ** 2 * (p3[0] - p2[0]);
  const dy = 3 * mt ** 2 * (p1[1] - p0[1]) + 6 * mt * t * (p2[1] - p1[1]) + 3 * t ** 2 * (p3[1] - p2[1]);
  return { x, y, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
}

const LEAVES = [0.14, 0.24, 0.35, 0.46, 0.57, 0.68, 0.78].map((t, i) => {
  const p = onStem(t);
  const side = i % 2 === 0 ? -1 : 1;
  return { ...p, rotate: p.angle + side * 52, length: 34 - i * 2.6 };
});

type Props = { className?: string; style?: CSSProperties; strokeWidth?: number; withFlower?: boolean; animated?: boolean };

/** Rameau : tige courbe, feuilles-mandorles alternées, fleur terminale facultative. */
export function Sprig({ className, style, strokeWidth = 1.1, withFlower = true, animated = false }: Props) {
  const tip = onStem(1);
  return (
    <svg viewBox="0 0 200 200" className={className} style={style} fill="none" stroke="currentColor" aria-hidden strokeLinecap="round">
      <path
        d="M14 196C58 150 112 104 184 16"
        strokeWidth={strokeWidth}
        pathLength={1}
        className={animated ? "sprig-stem" : undefined}
      />
      {LEAVES.map((leaf, i) => (
        <g key={i} transform={`translate(${leaf.x.toFixed(2)} ${leaf.y.toFixed(2)}) rotate(${leaf.rotate.toFixed(2)})`}>
          <path
            d={leafPath(leaf.length)}
            strokeWidth={strokeWidth}
            pathLength={1}
            className={animated ? "sprig-leaf" : undefined}
            style={animated ? ({ "--i": i } as CSSProperties) : undefined}
          />
          <path d={`M2 0H${leaf.length * 0.8}`} strokeWidth={strokeWidth * 0.6} opacity={0.6} />
        </g>
      ))}
      {withFlower && (
        <g transform={`translate(${tip.x.toFixed(2)} ${tip.y.toFixed(2)})`} className={animated ? "sprig-flower" : undefined}>
          {[0, 72, 144, 216, 288].map((r) => (
            <path key={r} d={leafPath(15)} transform={`rotate(${r - 90})`} strokeWidth={strokeWidth} />
          ))}
          <circle r={2.4} strokeWidth={strokeWidth} />
        </g>
      )}
    </svg>
  );
}

/** Rosace seule (cinq mandorles) — séparateur discret. */
export function Rosette({ className, strokeWidth = 1.2 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="-20 -20 40 40" className={className} fill="none" stroke="currentColor" aria-hidden>
      {[0, 72, 144, 216, 288].map((r) => (
        <path key={r} d={leafPath(15)} transform={`rotate(${r - 90})`} strokeWidth={strokeWidth} />
      ))}
      <circle r={2.2} strokeWidth={strokeWidth} />
    </svg>
  );
}
