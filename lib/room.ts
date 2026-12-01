/** Room geometry shared by the public plan and the admin editor (client-safe). */
export const ROOM = { width: 1000, height: 640 } as const;

export type TableShape = "round" | "rect";
export type Point = { x: number; y: number };

export function tableSize(shape: TableShape, capacity: number): { rx: number; ry: number } {
  if (shape === "rect") {
    return { rx: Math.max(44, Math.ceil(capacity / 2) * 15), ry: 28 };
  }
  const r = Math.max(34, Math.min(66, 20 + capacity * 3));
  return { rx: r, ry: r };
}

/** Chair centres relative to the table centre (rotation applied by the caller). */
export function chairPositions(shape: TableShape, capacity: number): (Point & { angle: number })[] {
  const { rx, ry } = tableSize(shape, capacity);
  if (shape === "round") {
    return Array.from({ length: capacity }, (_, i) => {
      const angle = (i / capacity) * 360 - 90;
      const rad = (angle * Math.PI) / 180;
      return { x: Math.cos(rad) * (rx + 17), y: Math.sin(rad) * (ry + 17), angle: angle + 90 };
    });
  }
  const top = Math.ceil(capacity / 2);
  const bottom = capacity - top;
  const row = (count: number, y: number, angle: number) =>
    Array.from({ length: count }, (_, i) => ({ x: -rx + ((i + 0.5) * (2 * rx)) / count, y, angle }));
  return [...row(top, -ry - 15, 0), ...row(bottom, ry + 15, 180)];
}

export function clampToRoom(p: Point, margin = 70): Point {
  return {
    x: Math.round(Math.min(ROOM.width - margin, Math.max(margin, p.x))),
    y: Math.round(Math.min(ROOM.height - margin, Math.max(margin + 20, p.y))),
  };
}
