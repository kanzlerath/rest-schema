import { chairs, type Item, type Pt } from "./model";

export function inFrame(items: Item[], a: Pt, b: Pt) {
  return items.filter(v =>
    chairs.includes(v.k) && !v.locked && !v.hidden &&
    v.x >= Math.min(a.x, b.x) && v.x <= Math.max(a.x, b.x) &&
    v.y >= Math.min(a.y, b.y) && v.y <= Math.max(a.y, b.y)
  ).map(v => v.id);
}

export function moveChairs(items: Item[], ids: string[], dx: number, dy: number) {
  const selected = new Set(ids);
  return items.map(v =>
    selected.has(v.id) && chairs.includes(v.k) && !v.locked && !v.hidden
      ? { ...v, x: v.x + dx, y: v.y + dy }
      : v
  );
}

export function duplicateChairs(items: Item[], source: Item[], step: number) {
  const used = new Set(items.filter(v => chairs.includes(v.k)).map(v => v.label));
  const span = (axis: "x" | "y") => {
    const values = source.map(v => v[axis]);
    return Math.max(...values) - Math.min(...values);
  };
  // Offset across the row, keeping the original column alignment.
  const horizontal = span("x") >= span("y");
  const gap = 16 + Math.max(...source.map(v => Math.max(v.w, v.h)));
  const offset = step * (gap + span(horizontal ? "y" : "x"));
  let next = 1;
  return source.map(v => {
    while (used.has(String(next))) next++;
    return {
      ...v, id: crypto.randomUUID() as string, label: String(next++),
      x: v.x + (horizontal ? 0 : offset),
      y: v.y + (horizontal ? offset : 0),
    };
  });
}
