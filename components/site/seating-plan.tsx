"use client";

import Link from "next/link";
import { useRef, useState, useTransition, type KeyboardEvent, type PointerEvent } from "react";
import { reserveSeatsAction, type SeatActionState } from "@/app/(site)/plan-de-table/actions";
import { ROOM, tableSize, type Point } from "@/lib/room";
import { RoomFloor, TableShapeView, Visitor, type SceneTable } from "./room-scene";

type Props = {
  tables: SceneTable[];
  /** Number of seats the visitor may hold; 0 = read-only. */
  partySize: number;
  /** Explanation shown when the plan is read-only. */
  readOnlyReason: "anonymous" | "rsvp" | "assigned" | null;
};

const ENTRANCE: Point = { x: 500, y: ROOM.height - 28 };

function standingPoint(table: SceneTable): Point {
  const { ry } = tableSize(table.shape, table.capacity);
  return { x: table.x, y: Math.min(ROOM.height - 8, table.y + ry + 52) };
}

export function SeatingPlan({ tables, partySize, readOnlyReason }: Props) {
  const mySeats = tables.flatMap((t) => t.seats.filter((s) => s.mine).map((s) => s.id));
  const myTable = tables.find((t) => t.seats.some((s) => s.mine));
  const [selectedId, setSelectedId] = useState<string | null>(myTable?.id ?? null);
  const [picked, setPicked] = useState<string[]>(mySeats);
  const [dragPoint, setDragPoint] = useState<Point | null>(null);
  const [zoom, setZoom] = useState(1);
  const [result, setResult] = useState<SeatActionState | null>(null);
  const [pending, startTransition] = useTransition();
  const svg = useRef<SVGSVGElement>(null);

  // Server data changed (after a save or a conflict): resync the selection.
  const serverKey = mySeats.join(",");
  const [syncedKey, setSyncedKey] = useState(serverKey);
  if (serverKey !== syncedKey) {
    setSyncedKey(serverKey);
    setPicked(mySeats);
  }

  const selected = tables.find((t) => t.id === selectedId) ?? null;
  const visitor = dragPoint ?? (selected ? standingPoint(selected) : ENTRANCE);
  const pickedSet = new Set(picked);
  const dirty = [...picked].sort().join() !== [...mySeats].sort().join();
  const canChoose = partySize > 0;

  const select = (id: string) => {
    setSelectedId(id);
    setResult(null);
  };

  const toRoom = (e: PointerEvent): Point => {
    const el = svg.current!;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(el.getScreenCTM()!.inverse());
    return { x: p.x, y: p.y };
  };

  const nearest = (p: Point) =>
    tables.reduce((best, t) => (Math.hypot(t.x - p.x, t.y - p.y) < Math.hypot(best.x - p.x, best.y - p.y) ? t : best), tables[0]);

  const moveWithKeys = (e: KeyboardEvent) => {
    const dir: Record<string, Point> = { ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 } };
    const v = dir[e.key];
    if (!v) return;
    e.preventDefault();
    const from = selected ?? { x: ENTRANCE.x, y: ENTRANCE.y, id: "" };
    const candidates = tables
      .filter((t) => t.id !== from.id && (t.x - from.x) * v.x + (t.y - from.y) * v.y > 0)
      .sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y));
    if (candidates[0]) select(candidates[0].id);
  };

  const toggleSeat = (id: string) => {
    setResult(null);
    setPicked((list) => {
      if (list.includes(id)) return list.filter((s) => s !== id);
      // Alone: choosing another seat simply moves the visitor.
      if (partySize === 1) return [id];
      return list.length < partySize ? [...list, id] : list;
    });
  };

  const save = () =>
    startTransition(async () => {
      setResult(await reserveSeatsAction(picked));
    });

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-sm text-pierre">Touchez une table ou faites glisser le personnage.</p>
          <div className="flex gap-1">
            <button type="button" className="h-10 w-10 border border-ligne bg-porcelaine" onClick={() => setZoom((z) => Math.max(1, z - 0.5))} aria-label="Réduire le plan" disabled={zoom === 1}>
              −
            </button>
            <button type="button" className="h-10 w-10 border border-ligne bg-porcelaine" onClick={() => setZoom((z) => Math.min(3, z + 0.5))} aria-label="Agrandir le plan" disabled={zoom === 3}>
              +
            </button>
          </div>
        </div>
        <div className="overflow-auto overscroll-contain">
          <svg ref={svg} viewBox={`0 0 ${ROOM.width} ${ROOM.height}`} className="block h-auto" style={{ width: `${zoom * 100}%`, minWidth: "34rem" }} role="group" aria-label="Plan de la salle vu de dessus">
            <RoomFloor />
            {tables.map((t) => (
              <g
                key={t.id}
                transform={`translate(${t.x} ${t.y})`}
                role="button"
                tabIndex={0}
                aria-pressed={t.id === selectedId}
                aria-label={`${t.label}, ${t.seats.filter((s) => !s.occupied).length} places libres sur ${t.capacity}`}
                className="cursor-pointer"
                onClick={() => select(t.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    select(t.id);
                  }
                  moveWithKeys(e);
                }}
              >
                <TableShapeView table={t} selected={t.id === selectedId} picked={t.seats.some((s) => pickedSet.has(s.id) || s.mine) ? pickedSet : undefined} />
              </g>
            ))}
            <g
              role="img"
              aria-label={selected ? `Vous êtes à la ${selected.label}` : "Vous êtes à l’entrée"}
              tabIndex={0}
              onKeyDown={moveWithKeys}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragPoint(toRoom(e));
              }}
              onPointerMove={(e) => dragPoint && setDragPoint(toRoom(e))}
              onPointerUp={(e) => {
                if (!dragPoint || !tables.length) return;
                select(nearest(toRoom(e)).id);
                setDragPoint(null);
              }}
              onPointerCancel={() => setDragPoint(null)}
              className="cursor-grab touch-none active:cursor-grabbing"
              style={{
                transform: `translate(${visitor.x}px, ${visitor.y}px)`,
                transition: dragPoint ? "none" : "transform 700ms cubic-bezier(0.22, 0.61, 0.36, 1)",
              }}
            >
              <rect x="-22" y="-52" width="44" height="58" fill="transparent" />
              <Visitor />
            </g>
          </svg>
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-pierre">
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm border border-pierre bg-porcelaine" /> Libre
          </li>
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-[#9a978f]" /> Occupée
          </li>
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm border-2 border-nuit bg-laiton" /> Votre place
          </li>
        </ul>
      </div>

      <div className="surface h-fit p-6 lg:sticky lg:top-28">
        {!selected ? (
          <p className="text-pierre">Choisissez une table pour voir ses places.</p>
        ) : (
          <>
            <h2 className="text-xl font-medium">{selected.label}</h2>
            <p className="text-sm text-pierre">
              {selected.seats.filter((s) => !s.occupied).length} place(s) libre(s) sur {selected.capacity}
            </p>
            <ul className="mt-5 grid grid-cols-4 gap-2">
              {selected.seats.map((seat) => {
                const mine = pickedSet.has(seat.id);
                const taken = seat.occupied && !seat.mine;
                return (
                  <li key={seat.id}>
                    <button
                      type="button"
                      disabled={!canChoose || taken || pending}
                      aria-pressed={mine}
                      aria-label={`Place ${seat.number} : ${mine ? "sélectionnée" : taken ? "occupée" : "libre"}`}
                      onClick={() => toggleSeat(seat.id)}
                      className="flex h-14 w-full flex-col items-center justify-center border border-ligne bg-ivoire text-sm enabled:hover:border-nuit disabled:cursor-default aria-pressed:border-nuit aria-pressed:bg-nuit aria-pressed:text-ivoire"
                    >
                      <span className="font-medium">{seat.number}</span>
                      <span className="text-[0.6rem] opacity-70">{mine ? "vous" : taken ? "prise" : "libre"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {canChoose && (
          <div className="mt-6 border-t border-ligne pt-5">
            <p className="text-sm">
              {picked.length} place(s) choisie(s) sur {partySize} possible(s).
            </p>
            <button type="button" className="btn btn-primary mt-3 w-full" onClick={save} disabled={!dirty || pending}>
              {pending ? "Enregistrement…" : picked.length === 0 && mySeats.length ? "Libérer mes places" : "Réserver"}
            </button>
          </div>
        )}
        {readOnlyReason && (
          <p className="mt-6 border-t border-ligne pt-5 text-sm text-pierre">
            {readOnlyReason === "assigned" && "Les places sont attribuées par l’organisation."}
            {readOnlyReason === "anonymous" && (
              <>
                Pour choisir votre place, ouvrez le lien personnel reçu avec{" "}
                <Link href="/invitation" className="link">
                  votre invitation
                </Link>
                .
              </>
            )}
            {readOnlyReason === "rsvp" && (
              <>
                <Link href="/presence" className="link">
                  Confirmez votre présence
                </Link>{" "}
                pour choisir votre place.
              </>
            )}
          </p>
        )}
        <p role="status" className={`mt-3 text-sm ${result?.ok ? "text-succes" : "text-erreur"}`}>
          {result?.message}
        </p>
      </div>

      <details className="surface p-5 lg:col-span-2">
        <summary className="cursor-pointer font-medium">Vue en liste (accessible)</summary>
        <ul className="mt-4 divide-y divide-ligne">
          {tables.map((t) => {
            const mine = t.seats.filter((s) => s.mine).map((s) => s.number);
            return (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <span>
                  <span className="font-medium">{t.label}</span> — {t.seats.filter((s) => !s.occupied).length} libre(s) sur {t.capacity}
                  {mine.length > 0 && <span className="text-laiton"> · vos places : {mine.join(", ")}</span>}
                </span>
                <button type="button" className="link" onClick={() => select(t.id)}>
                  Voir les places
                </button>
              </li>
            );
          })}
        </ul>
      </details>
    </div>
  );
}
