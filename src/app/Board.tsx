import { useEffect, useRef, useState, PointerEvent as PE } from "react";
import {
  MousePointer2,
  Hand,
  BrickWall,
  Type,
  Shapes,
  MoveUpRight,
  ImagePlus,
  Minus,
  Plus,
  Maximize,
  Magnet,
  Grid2X2,
  UsersRound,
  Utensils,
  ChevronDown,
} from "lucide-react";
import {
  Item,
  Kind,
  Pt,
  tables,
  chairs,
  seats,
  world,
  local,
  dist,
  at,
  nearest,
  openings,
  segment,
  make,
  purple,
} from "./model";
import { inFrame, moveChairs, rotateChairs, type ChairFrame } from "./chairSelection";
import { Art } from "./art";
export type Tool = Kind | "select" | "hand";
export function updateItems(
  items: Item[],
  o: Item,
  patch: Partial<Item>,
  join = true,
) {
  const next = { ...o, ...patch };
  let changed = items.map((v) => {
    if (v.id === o.id) return next;
    if (join && o.k === "wall" && v.k === "wall" && !v.locked) {
      const ends = [at(v, 0), at(v, 1)].map((p) =>
        dist(p, at(o, 0)) < 0.1
          ? at(next, 0)
          : dist(p, at(o, 1)) < 0.1
            ? at(next, 1)
            : p,
      );
      if (dist(ends[0], at(v, 0)) < 0.0001 && dist(ends[1], at(v, 1)) < 0.0001) return v;
      return { ...v, ...segment(ends[0], ends[1]) };
    }
    return v;
  });
  return changed.map((v) => {
    const wall = v.host && changed.find((w) => w.id === v.host);
    return wall && v.id !== o.id ? { ...v, ...at(wall, v.t ?? 0.5) } : v;
  });
}
type Props = {
  items: Item[];
  o?: Item;
  select: (id: string, i?: number) => void;
  box?: ChairFrame;
  ids: string[];
  selectChairs: (ids: string[]) => void;
  index: number;
  tool: Tool;
  setTool: (s: Tool) => void;
  commit: (items: Item[], live?: boolean) => void;
  insert: (k: Kind, p: Pt) => void;
  upload: () => void;
  preview: boolean;
  center: React.MutableRefObject<Pt>;
  svg: React.RefObject<SVGSVGElement | null>;
};
type Drag = {
  type: string;
  p: Pt;
  items: Item[];
  o?: Item;
  i: number;
  pan: Pt;
  started?: boolean;
  pivot?: ChairFrame;
  group?: string[];
  angle: number;
};
export default function Board({
  items,
  o,
  select,
  ids,
  box,
  selectChairs,
  index,
  tool,
  setTool,
  commit,
  insert,
  upload,
  preview,
  center,
  svg,
}: Props) {
  const area = useRef<HTMLDivElement>(null),
    drag = useRef<Drag | null>(null);
  const [frame, setFrame] = useState<{ a: Pt; b: Pt }>();
  const [size, resize] = useState({ x: 900, y: 800 }),
    [pan, move] = useState({ x: 0, y: 0 }),
    [zoom, z] = useState(1),
    [grid, G] = useState(true),
    [snap, S] = useState(true),
    [menu, M] = useState(false),
    [start, A] = useState<Pt>(),
    [end, B] = useState<Pt>(),
    [first, F] = useState<Pt>(),
    [space, H] = useState(false);
  useEffect(() => {
    const observer = new ResizeObserver(([e]) =>
      resize({ x: e.contentRect.width, y: e.contentRect.height }),
    );
    observer.observe(area.current!);
    const key = (e: KeyboardEvent) => {
      if (
        e.code === "Space" &&
        !["INPUT", "SELECT"].includes((e.target as HTMLElement).tagName)
      ) {
        H(e.type === "keydown");
        e.preventDefault();
      }
      if (e.key === "Escape" || e.key === "Enter") {
        drag.current = null;
        setFrame(undefined);
        A(undefined);
        M(false);
      }
    };
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    return () => {
      observer.disconnect();
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
    };
  }, []);
  useEffect(() => {
    drag.current = null;
    setFrame(undefined);
    A(undefined);
    M(false);
  }, [tool, preview]);
  const scale =
      Math.max(0.045, Math.min((size.x - 80) / 1600, (size.y - 209) / 1300)) *
      zoom,
    u = 1 / scale,
    cx = size.x / 2 + pan.x,
    cy = size.y / 2 + pan.y + 5;
  const pos = (x: number, y: number) => ({
    x: (x - area.current!.getBoundingClientRect().left - cx) * u + 800,
    y: (y - area.current!.getBoundingClientRect().top - cy) * u + 650,
  });
  center.current = { x: 800 - pan.x * u, y: 650 - pan.y * u };
  useEffect(() => {
    const node = area.current;
    if (!node) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? size.y : 1;
      if (e.ctrlKey || e.metaKey) {
        const f = Math.min(5, Math.max(0.2, zoom * Math.exp(-e.deltaY * unit * 0.0015)));
        const rect = node.getBoundingClientRect();
        const x = e.clientX - rect.left - size.x / 2;
        const y = e.clientY - rect.top - size.y / 2 - 5;
        move({ x: x + (pan.x - x) * f / zoom, y: y + (pan.y - y) * f / zoom });
        z(f);
      } else {
        move(p => ({ x: p.x - e.deltaX * unit, y: p.y - e.deltaY * unit }));
      }
    };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, [zoom, pan, size]);
  const line = tool === "wall" || tool === "line" || tool === "arrow";
  const hand = space || preview || tool === "hand";
  function point(p: Pt, a?: Pt, shift = false) {
    let q = { ...p };
    if (a && shift) {
      const ang =
        (Math.round((Math.atan2(p.y - a.y, p.x - a.x) * 4) / Math.PI) *
          Math.PI) /
        4;
      q = {
        x: a.x + dist(a, p) * Math.cos(ang),
        y: a.y + dist(a, p) * Math.sin(ang),
      };
    }
    if (tool === "wall" && a && first && dist(q, first) <= 12 * u && dist(a, first) > 4) return first;
    if (snap) {
      let n = nearest(items, q, "", 12 * u);
      if (n.host) return { x: n.x!, y: n.y! };
      q = { x: Math.round(q.x / 10) * 10, y: Math.round(q.y / 10) * 10 };
    }
    return q;
  }
  function down(e: PE, type = "bg", v?: Item, i = -1) {
    e.stopPropagation();
    M(false);
    const p = pos(e.clientX, e.clientY);
    let group: string[] | undefined;
    let pivot: ChairFrame | undefined;
    if (hand || e.button === 1 || e.button === 2) type = "pan";
    else if (line) {
      const q = point(p, start, e.shiftKey);
      if (!start) {
        A(q);
        F(q);
        B(q);
      } else if (dist(start, q) > 4) {
        const previous = tool === "wall" ? [...items].reverse().find(v => v.k === "wall") : undefined;
        const obj = { ...make(tool), ...(previous ? { h: previous.h, fill: previous.fill, cap: previous.cap } : {}), ...segment(start, q) };
        commit([...items, obj]);
        if (tool === "wall" && first && dist(first, q) > 1 && e.detail < 2) {
          A(q);
          B(q);
        } else {
          A(undefined);
          setTool("select");
          select(obj.id);
        }
      } else if (e.detail >= 2) {
        A(undefined);
        setTool("select");
      }
      return;
    } else if (tool !== "select") {
      insert(tool, p);
      return;
    } else if (type === "rotateGroup" && box) {
      pivot = box;
    } else if (type === "move" && v && chairs.includes(v.k)) {
      if (v.locked) return;
      if (e.shiftKey) {
        const current = o && chairs.includes(o.k) && !o.hidden && !o.locked ? ids : [];
        selectChairs(current.includes(v.id)
          ? current.filter(id => id !== v.id)
          : [...current, v.id]);
        return;
      }
      if (ids.length > 1 && ids.includes(v.id)) group = ids;
      else select(v.id);
    } else if (type === "bg" || (e.shiftKey && (type === "move" || type === "seat"))) {
      type = "frame";
      group = e.shiftKey && o && chairs.includes(o.k) && !o.hidden && !o.locked ? ids : [];
      setFrame({ a: p, b: p });
    } else if (v) {
      select(v.id, type === "seat" || type === "spin" ? i : -1);
      if (v.locked) return;
    }
    svg.current?.setPointerCapture(e.pointerId);
    const origin = pivot ?? v;
    drag.current = {
      pivot,
      group,
      type,
      p,
      items,
      o: v,
      i,
      pan,
      angle: origin ? Math.atan2(p.y - origin.y, p.x - origin.x) : 0,
    };
  }
  function motion(e: PE) {
    const p = pos(e.clientX, e.clientY),
      d = drag.current;
    if (!d) {
      if (start) B(point(p, start, e.shiftKey));
      return;
    }
    if (d.type === "frame") {
      setFrame({ a: d.p, b: p });
      return;
    }
    if (d.type === "pan") {
      const rect = area.current!.getBoundingClientRect();
      move({
        x: e.clientX - rect.left - size.x / 2 - (d.p.x - 800) * scale,
        y: e.clientY - rect.top - size.y / 2 - 5 - (d.p.y - 650) * scale,
      });
      if (start) B(point(d.p, start, e.shiftKey));
      return;
    }
    if (d.pivot) {
      const center = d.pivot;
      if (dist(p, center) < 3 * u) return;
      const angle = Math.atan2(p.y - center.y, p.x - center.x) - d.angle;
      const step = e.shiftKey ? 15 : 1;
      const degrees = Math.round(Math.atan2(Math.sin(angle), Math.cos(angle)) * 180 / Math.PI / step) * step;
      if (!degrees && !d.started) return;
      commit(rotateChairs(d.items, center, degrees), d.started);
      d.started = true;
      return;
    }
    const v = d.o;
    if (!v || (!d.started && dist(p, d.p) < 2 * u)) return;
    if (d.group) {
      commit(moveChairs(d.items, d.group, p.x - d.p.x, p.y - d.p.y), d.started);
      d.started = true;
      return;
    }
    const l = local(v, p),
      orig = local(v, d.p);
    let patch: Partial<Item> = {};
    if (d.type === "move") {
      let q = { x: v.x + p.x - d.p.x, y: v.y + p.y - d.p.y };
      patch = q;
      if (openings.includes(v.k)) {
        patch = { ...q, host: undefined, ...(snap ? nearest(d.items, q, "", 12 * u) : {}) };
      } else if (v.k === "wall" && snap) {
        for (const t of [0, 1]) {
          const a = at({ ...v, ...q }, t),
            b = nearest(d.items, a, v.id, 12 * u);
          if (b.host) {
            patch = { x: q.x + b.x! - a.x, y: q.y + b.y! - a.y };
            break;
          }
        }
      }
    }
    if (d.type === "rotate") {
      const r =
        v.r + ((Math.atan2(p.y - v.y, p.x - v.x) - d.angle) * 180) / Math.PI;
      patch = {
        r: Math.round(r / (e.shiftKey ? 15 : 1)) * (e.shiftKey ? 15 : 1),
        host: undefined,
      };
    }
    if (d.type === "resize") {
      const f = Math.max(0.1, Math.abs(l.x / orig.x)),
        g = Math.max(0.1, Math.abs(l.y / orig.y));
      const ratio = e.shiftKey || v.linked;
      patch = {
        w: Math.max(4, v.w * f),
        h: Math.max(4, v.h * (ratio ? f : g)),
        ...(v.scaleSeats ? { seatSize: v.seatSize * f } : {}),
        ...(v.k === "text" ? { size: v.size * f } : {}),
      };
    }
    if (d.type === "curve") patch = { curve: Math.abs(l.y) < 6 ? 0 : l.y };
    if (d.type === "end") {
      const n = snap ? nearest(d.items, p, v.id, 12 * u) : {},
        q = n.host ? { x: n.x!, y: n.y! } : p;
      patch = d.i === 0 ? segment(q, at(v, 1)) : segment(at(v, 0), q);
    }
    if (d.type === "spin") {
      const t = seats(v)[d.i],
        c = v.custom[d.i] || {},
        step = e.shiftKey ? 15 : 1;
      const angle =
        (c.angle || 0) +
        ((Math.atan2(l.y - t.y, l.x - t.x) -
          Math.atan2(orig.y - t.y, orig.x - t.x)) *
          180) /
          Math.PI;
      patch = {
        custom: {
          ...v.custom,
          [d.i]: { ...c, angle: Math.round(angle / step) * step },
        },
      };
    }
    if (d.type === "seat") {
      const c = v.custom[d.i] || {};
      patch = {
        custom: {
          ...v.custom,
          [d.i]: {
            ...c,
            x: (c.x || 0) + l.x - orig.x,
            y: (c.y || 0) + l.y - orig.y,
          },
        },
      };
    }
    commit(updateItems(d.items, v, patch, snap), d.started);
    d.started = true;
  }
  function finish(e?: PE) {
    const d = drag.current;
    if (d?.type === "frame" && e) {
      const end = pos(e.clientX, e.clientY);
      selectChairs([...new Set([...(d.group ?? []), ...inFrame(items, d.p, end)])]);
    } else if (d?.group && d.o && !d.started && e) {
      select(d.o.id);
    }
    drag.current = null;
    setFrame(undefined);
  }
  function selection(v: Item) {
    let a = v.w / 2,
      b = v.h / 2;
    if (tables.includes(v.k)) {
      a += v.gap + v.seatSize;
      b += v.gap + v.seatSize;
    }
    a += 9 * u;
    b += 9 * u;
    const h = (x: number, y: number, t: string, i = 0) => (
      <circle
        key={x + ":" + y}
        cx={x}
        cy={y}
        r={(t === "rotate" ? 10 : 4.7) * u}
        stroke={purple}
        strokeWidth={1.7 * u}
        fill={t === "curve" ? purple : "white"}
        cursor={t === "resize" ? "nwse-resize" : "grab"}
        onPointerDown={(e) => down(e, t, v, i)}
      />
    );
    const t = index >= 0 && tables.includes(v.k) ? seats(v)[index] : null;
    if (t && !t.hidden && !v.locked) {
      const y = -v.seatSize * 0.6 - 23 * u;
      return (
        <g
          transform={`translate(${v.x} ${v.y}) rotate(${v.r}) translate(${t.x} ${t.y}) rotate(${t.r})`}
        >
          <path
            d={`M0 ${-v.seatSize * 0.6} V${y}`}
            stroke={purple}
            strokeWidth={1.4 * u}
          />
          <g
            transform={`translate(0 ${y}) scale(${u})`}
            cursor="grab"
            onPointerDown={(e) => down(e, "spin", v, index)}
          >
            <circle r="10" fill="white" stroke={purple} strokeWidth={1.6} />
            <path
              d="M4 0 A4 4 0 1 1 2 -3.5 L3 -5 M2 -3.5 L0 -2"
              fill="none"
              stroke={purple}
              strokeWidth={1.6}
            />
          </g>
        </g>
      );
    }
    return (
      <g transform={`translate(${v.x} ${v.y}) rotate(${v.r})`}>
        {["wall", "arrow", "line"].includes(v.k) ? (
          <>
            {!v.locked && <>{h(-v.w / 2, 0, "end")}{h(v.w / 2, 0, "end", 1)}{h(0, v.curve, "curve")}</>}
          </>
        ) : (
          <>
            <rect
              x={-a}
              y={-b}
              width={2 * a}
              height={2 * b}
              rx={2 * u}
              stroke={purple}
              strokeWidth={1.6 * u}
              fill="none"
              pointerEvents="none"
            />
            {!v.locked && (
              <>
                <path
                  d={`M0 ${-b} v${-18 * u}`}
                  stroke={purple}
                  strokeWidth={1.4 * u}
                />
                {h(0, -b - 27 * u, "rotate")}
                <g
                  transform={`translate(0 ${-b - 27 * u}) scale(${u})`}
                  pointerEvents="none"
                >
                  <path
                    d="M4 0 A4 4 0 1 1 2 -3.5 L3 -5 M2 -3.5 L0 -2"
                    fill="none"
                    stroke={purple}
                    strokeWidth={1.6}
                  />
                </g>
                {[-a, a].flatMap((x) => [-b, b].map((y) => h(x, y, "resize")))}
              </>
            )}
          </>
        )}
      </g>
    );
  }
  const visible = items.filter((v) => !v.hidden),
    tableN = visible.filter((i) => tables.includes(i.k)).length,
    seatN = visible.reduce(
      (n, v) =>
        n +
        (tables.includes(v.k)
          ? seats(v).filter((s) => !s.hidden).length
          : ["chair", "arm", "bar", "bench"].includes(v.k)
            ? 1
            : 0),
      0,
    );
  const plural = (n: number, forms: string[]) =>
    n +
    " " +
    forms[
      n % 100 > 10 && n % 100 < 15
        ? 2
        : n % 10 === 1
          ? 0
          : n % 10 >= 2 && n % 10 <= 4
            ? 1
            : 2
    ];
  const tools = [
    ["select", "Выбрать (V) · Стулья — рамкой или Shift + клик", MousePointer2],
    ["hand", "Перемещение (H)", Hand],
    ["wall", "Стена (W)", BrickWall],
    ["text", "Текст (T)", Type],
    ["shapes", "Фигуры", Shapes],
    ["arrow", "Стрелка", MoveUpRight],
    ["image", "Подложка", ImagePlus],
  ] as const;
  const zoomTo = (f: number) => {
    let next = Math.max(0.2, Math.min(5, f));
    move({ x: (pan.x * next) / zoom, y: (pan.y * next) / zoom });
    z(next);
  };
  function fit() {
    let x = Infinity,
      y = Infinity,
      X = -Infinity,
      Y = -Infinity;
    for (const v of items)
      if (!v.hidden) {
        let pad = tables.includes(v.k) ? v.seatSize + v.gap : 0;
        for (const i of [-1, 1])
          for (const j of [-1, 1]) {
            let p = world(
              v,
              (v.w / 2 + pad) * i,
              (v.h / 2 + pad) * j + v.curve,
            );
            x = Math.min(x, p.x);
            X = Math.max(X, p.x);
            y = Math.min(y, p.y);
            Y = Math.max(Y, p.y);
          }
      }
    if (!isFinite(x)) {
      move({ x: 0, y: 0 });
      z(1);
      return;
    }
    let f = Math.min((size.x - 80) / (X - x), (size.y - 209) / (Y - y));
    z(Math.max(0.1, (f * zoom) / scale));
    move({ x: (800 - (X + x) / 2) * f, y: (650 - (Y + y) / 2) * f });
  }
  return (
    <div
      className={"board " + (grid && !preview ? "dots" : "")}
      ref={area}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        let k = e.dataTransfer.getData("kind") as Kind;
        if (k && !preview) insert(k, pos(e.clientX, e.clientY));
      }}

    >
      <svg
        ref={svg}
        className="scene"
        style={{
          cursor: hand ? "grab" : tool === "select" ? "default" : "crosshair",
        }}
        viewBox={`${800 - cx * u} ${650 - cy * u} ${size.x * u} ${size.y * u}`}
        onPointerDown={(e) => down(e)}
        onPointerMove={motion}
        onPointerUp={finish}
        onPointerCancel={() => finish()}
        onContextMenu={(e) => {
          e.preventDefault();

        }}
      >
        <g id="drawing">
          {items.map(
            (v) =>
              !v.hidden && (
                <g
                  key={v.id}
                  transform={`translate(${v.x} ${v.y}) rotate(${v.r})`}
                  opacity={v.opacity / 100}
                  style={{
                    cursor: hand
                      ? "grab"
                      : tool === "select"
                        ? v.locked
                          ? "default"
                          : "move"
                        : "crosshair",
                    pointerEvents: v.locked ? "none" : "auto",
                  }}
                  onPointerDown={(e) => down(e, "move", v)}
                >
                  <Art
                    o={v}
                    hit={(e, i) => down(e, "seat", v, i)}
                    active={!preview && o === v ? index : -1}
                  />
                </g>
              ),
          )}
        </g>
        {!preview && tool === "select" && ids.length === 1 && o && !o.hidden && selection(o)}
        {!preview && tool === "select" && ids.length > 1 && visible.filter(v => ids.includes(v.id)).map(v => (
          <rect key={v.id} transform={`translate(${v.x} ${v.y}) rotate(${v.r})`}
            x={-v.w / 2} y={-v.h / 2} width={v.w} height={v.h} rx={3 * u}
            fill={purple} fillOpacity={0.09} stroke={purple} strokeWidth={2 * u}
            pointerEvents="none" />
        ))}
        {!preview && tool === "select" && box && (
          <g transform={`translate(${box.x} ${box.y}) rotate(${box.r})`}>
            <g pointerEvents="none" stroke={purple} strokeWidth={1.4 * u} fill="none">
              <rect x={-box.w / 2 - 4 * u} y={-box.h / 2 - 4 * u}
                width={box.w + 8 * u} height={box.h + 8 * u} rx={4 * u} />
              <path d={`M0 ${-box.h / 2 - 4 * u} v${-18 * u}`} />
              <circle r={3 * u} fill="white" />
            </g>
            <g transform={`translate(0 ${-box.h / 2 - 33 * u}) scale(${u})`}
              cursor="grab" onPointerDown={e => down(e, "rotateGroup")}>
              <title>Повернуть группу · Shift — шаг 15°</title>
              <circle r={12} fill="white" stroke={purple} strokeWidth={1.6} />
              <path d="M5 0 A5 5 0 1 1 2 -4.6 L4 -3 M4 -7 V-3 H0"
                fill="none" stroke={purple} strokeWidth={1.6} strokeLinecap="round" />
            </g>
          </g>
        )}
        {frame && (
          <rect x={Math.min(frame.a.x, frame.b.x)} y={Math.min(frame.a.y, frame.b.y)}
            width={Math.abs(frame.b.x - frame.a.x)} height={Math.abs(frame.b.y - frame.a.y)}
            fill={purple} fillOpacity={0.1} stroke={purple} strokeWidth={u}
            strokeDasharray={`${5 * u} ${3 * u}`} pointerEvents="none" />
        )}
        {start && end && (
          <>
            <line
              x1={start.x}
              y1={start.y}
              x2={end.x}
              y2={end.y}
              stroke={purple}
              strokeOpacity={0.65}
              strokeWidth={14}
            />
            <circle {...{ cx: start.x, cy: start.y }} r={6 * u} fill={purple} pointerEvents="none" />
            <circle cx={end.x} cy={end.y} r={7 * u} fill="white" stroke={purple} strokeWidth={2 * u} pointerEvents="none" />
            {tool === "wall" && first && <circle cx={first.x} cy={first.y} r={9 * u} fill="none" stroke={purple} strokeWidth={2 * u} pointerEvents="none" />}
            <text
              x={end.x + 12 * u}
              y={end.y - 12 * u}
              fontSize={14 * u}
              fill={purple}
            >
              {Math.round(dist(start, end))} см
            </text>
          </>
        )}
      </svg>
      {!preview && (
        <>
          <div className="float tools">
            {tools.map(([id, label, I]) => (
              <button
                key={id}
                title={label}
                className={
                  tool === id ||
                  (id === "shapes" &&
                    (menu || ["box", "ellipse", "line"].includes(tool)))
                    ? "active"
                    : ""
                }
                onClick={() => {
                  if (id === "image") upload();
                  else if (id === "shapes") M(!menu);
                  else {
                    setTool(id);
                    M(false);
                    if (id !== "select") select("");
                  }
                }}
              >
                <I fill={id === "select" ? "currentColor" : "none"} />
                {id === "shapes" && <ChevronDown size={12} />}
              </button>
            ))}
            {menu && (
              <div className="popup">
                <button
                  onClick={() => {
                    M(false);
                    setTool("box");
                  }}
                >
                  Прямоугольник
                </button>
                <button
                  onClick={() => {
                    M(false);
                    setTool("ellipse");
                  }}
                >
                  Эллипс
                </button>
                <button
                  onClick={() => {
                    M(false);
                    setTool("line");
                  }}
                >
                  Линия
                </button>
              </div>
            )}
          </div>
          {tool !== "select" && tool !== "hand" && (
            <div className="hint">
              {line
                ? "ЛКМ — точки · ПКМ — холст · Shift — угол 45° · Enter / Esc — завершить"
                : "Укажите место на схеме"}
            </div>
          )}
          <div className="float stats">
            <Utensils />
            {plural(tableN, ["стол", "стола", "столов"])}
            <i />
            <UsersRound />
            {plural(seatN, ["место", "места", "мест"])}
          </div>
        </>
      )}
      <div className="float zoom">
        {!preview && (
          <>
            <button
              title="Сетка"
              className={grid ? "linked" : ""}
              onClick={() => G(!grid)}
            >
              <Grid2X2 />
            </button>
            <button
              title="Привязка и общие узлы стен"
              className={snap ? "linked" : ""}
              onClick={() => S(!snap)}
            >
              <Magnet />
            </button>
            <i />
          </>
        )}
        <button title="Уменьшить" onClick={() => zoomTo(zoom - 0.1)}>
          <Minus />
        </button>
        <button
          onClick={() => {
            move({ x: 0, y: 0 });
            z(1);
          }}
        >
          {Math.round(zoom * 100)}%
        </button>
        <button title="Увеличить" onClick={() => zoomTo(zoom + 0.1)}>
          <Plus />
        </button>
        <i />
        <button title="Показать всё" onClick={fit}>
          <Maximize />
        </button>
      </div>
    </div>
  );
}
