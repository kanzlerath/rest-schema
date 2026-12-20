import { chairs, turn, rad, type Item, type Pt } from "./model";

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

// Use a chair's local axes so the bounding box and pivot follow the group
// through repeated rotations, including asymmetric arrangements.
export function chairFrame(items: Item[], ids: string[]) {
  const selected = new Set(ids);
  const group = items.filter(v =>
    selected.has(v.id) && chairs.includes(v.k) && !v.locked && !v.hidden
  );
  if (group.length < 2) return;
  const r = group[0].r;
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const v of group) {
    const p = turn(v.x, v.y, -r);
    const c = Math.abs(Math.cos(rad(v.r - r)));
    const s = Math.abs(Math.sin(rad(v.r - r)));
    const a = (v.w * c + v.h * s) / 2;
    const b = (v.w * s + v.h * c) / 2;
    left = Math.min(left, p.x - a);
    right = Math.max(right, p.x + a);
    top = Math.min(top, p.y - b);
    bottom = Math.max(bottom, p.y + b);
  }
  return {
    ...turn((left + right) / 2, (top + bottom) / 2, r),
    r, w: right - left, h: bottom - top,
    members: new Set(group.map(v => v.id)),
  };
}

export type ChairFrame = NonNullable<ReturnType<typeof chairFrame>>;

export function rotateChairs(items: Item[], box: ChairFrame, degrees: number) {
  return items.map(v => {
    if (!box.members.has(v.id)) return v;
    const p = turn(v.x - box.x, v.y - box.y, degrees);
    return { ...v, x: box.x + p.x, y: box.y + p.y, r: v.r + degrees };
  });
}
