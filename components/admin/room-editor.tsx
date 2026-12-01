"use client";

import { useRef, useState, useTransition, type PointerEvent } from "react";
import { moveTableAction } from "@/app/admin/actions";
import { RoomFloor, TableShapeView, type SceneTable } from "@/components/site/room-scene";
import { clampToRoom, ROOM, type Point } from "@/lib/room";

/** Drag tables on the plan; the position is saved on release. */
export function RoomEditor({ tables }: { tables: SceneTable[] }) {
  const svg = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<({ id: string } & Point) | null>(null);
  const [message, setMessage] = useState("");
  const [, startTransition] = useTransition();
  const [overrides, setOverrides] = useState<Record<string, Point>>({});

  const toRoom = (e: PointerEvent): Point => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
    return clampToRoom({ x: p.x, y: p.y });
  };

  return (
    <div>
      <div className="overflow-auto">
        <svg ref={svg} viewBox={`0 0 ${ROOM.width} ${ROOM.height}`} className="block h-auto w-full min-w-[34rem]" role="img" aria-label="Éditeur de la salle">
          <RoomFloor />
          {tables.map((t) => {
            const pos = drag?.id === t.id ? drag : (overrides[t.id] ?? t);
            return (
              <g
                key={t.id}
                transform={`translate(${pos.x} ${pos.y})`}
                className="cursor-move touch-none"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDrag({ id: t.id, x: pos.x, y: pos.y });
                }}
                onPointerMove={(e) => drag?.id === t.id && setDrag({ id: t.id, ...toRoom(e) })}
                onPointerUp={(e) => {
                  if (drag?.id !== t.id) return;
                  const p = toRoom(e);
                  setDrag(null);
                  if (p.x === pos.x && p.y === pos.y) return;
                  setOverrides((o) => ({ ...o, [t.id]: p }));
                  startTransition(async () => {
                    const result = await moveTableAction(t.id, p.x, p.y);
                    setMessage(result?.message ?? "");
                  });
                }}
              >
                <TableShapeView table={t} selected={drag?.id === t.id} />
              </g>
            );
          })}
        </svg>
      </div>
      <p role="status" className="field-hint">
        {message || "Faites glisser une table pour la déplacer (ou saisissez X et Y ci-dessous)."}
      </p>
    </div>
  );
}
