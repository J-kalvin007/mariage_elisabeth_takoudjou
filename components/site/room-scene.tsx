import { chairPositions, ROOM, tableSize, type TableShape } from "@/lib/room";

export type SceneTable = {
  id: string;
  label: string;
  shape: TableShape;
  capacity: number;
  x: number;
  y: number;
  rotation: number;
  seats: { id: string; number: number; occupied: boolean; mine: boolean }[];
};

/** Fond de salle : sol, estrade d'honneur, entrée. */
export function RoomFloor() {
  return (
    <g aria-hidden>
      <rect x="1" y="1" width={ROOM.width - 2} height={ROOM.height - 2} fill="#fcfaf5" stroke="#e3d9c6" strokeWidth="2" />
      <path d="M340 2H660V40C610 72 390 72 340 40Z" fill="#f6f1e7" stroke="#d4bc8e" />
      <text x="500" y="40" textAnchor="middle" fontSize="15" letterSpacing="5" fill="#80612c">
        MARIÉS
      </text>
      <path d={`M440 ${ROOM.height - 1}H560`} stroke="#f6f1e7" strokeWidth="6" />
      <text x="500" y={ROOM.height - 14} textAnchor="middle" fontSize="13" letterSpacing="4" fill="#5e5a54">
        ENTRÉE
      </text>
    </g>
  );
}

/**
 * Table vue de dessus avec ses chaises. L'état d'une chaise est lisible sans la
 * couleur seule : libre = contour, occupée = pleine avec point, vôtre = pleine
 * avec anneau.
 */
export function TableShapeView({ table, selected, picked }: { table: SceneTable; selected: boolean; picked?: Set<string> }) {
  const { rx, ry } = tableSize(table.shape, table.capacity);
  const chairs = chairPositions(table.shape, table.capacity);
  const free = table.seats.filter((s) => !s.occupied).length;
  return (
    <g>
      <g transform={`rotate(${table.rotation})`}>
        {chairs.map((c, i) => {
          const seat = table.seats[i];
          const mine = seat ? (picked ? picked.has(seat.id) : seat.mine) : false;
          const occupied = Boolean(seat?.occupied && !seat.mine);
          return (
            <g key={i} transform={`translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${c.angle})`}>
              <rect x="-10" y="-9" width="20" height="18" rx="7" fill={mine ? "#80612c" : occupied ? "#9a978f" : "#fcfaf5"} stroke={mine ? "#121b33" : "#8d897f"} strokeWidth={mine ? 2.5 : 1.2} />
              {occupied && <circle r="2.6" fill="#fcfaf5" />}
            </g>
          );
        })}
        {table.shape === "round" ? (
          <>
            <circle cy="4" r={rx} fill="#121b33" opacity="0.1" />
            <circle r={rx} fill={selected ? "#121b33" : "#f6f1e7"} stroke={selected ? "#121b33" : "#d4bc8e"} strokeWidth="1.5" />
          </>
        ) : (
          <>
            <rect x={-rx} y={-ry + 4} width={rx * 2} height={ry * 2} rx="10" fill="#121b33" opacity="0.1" />
            <rect x={-rx} y={-ry} width={rx * 2} height={ry * 2} rx="10" fill={selected ? "#121b33" : "#f6f1e7"} stroke={selected ? "#121b33" : "#d4bc8e"} strokeWidth="1.5" />
          </>
        )}
      </g>
      <text textAnchor="middle" y="-1" fontSize="14" fontWeight="500" fill={selected ? "#f6f1e7" : "#121b33"}>
        {table.label}
      </text>
      <text textAnchor="middle" y="16" fontSize="11" fill={selected ? "#d4bc8e" : "#5e5a54"}>
        {free === 0 ? "complète" : `${free} libre${free > 1 ? "s" : ""}`}
      </text>
    </g>
  );
}

/** Petit personnage symbolisant le visiteur (origine : sous ses pieds). */
export function Visitor() {
  return (
    <g aria-hidden>
      <ellipse cx="0" cy="1" rx="14" ry="4" fill="#121b33" opacity="0.18" />
      <path d="M-11 0C-11 -22 -7 -30 0 -30S11 -22 11 0Z" fill="#24355f" stroke="#fcfaf5" strokeWidth="1.5" />
      <circle cx="0" cy="-39" r="8.5" fill="#80612c" stroke="#fcfaf5" strokeWidth="1.5" />
      <path d="M-4 -26L0 -19L4 -26" fill="none" stroke="#d4bc8e" strokeWidth="1.5" />
    </g>
  );
}
