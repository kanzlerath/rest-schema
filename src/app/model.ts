export const names = {
  rect: "Прямоугольный",
  round: "Круглый",
  square: "Квадратный",
  oval: "Овальный",
  chair: "Обычный",
  bar: "Барный",
  arm: "Кресло",
  bench: "Диван",
  wall: "Стена",
  door: "Дверь",
  window: "Окно",
  double: "Двойная дверь",
  plant: "Растение",
  text: "Текст",
  box: "Прямоугольник",
  ellipse: "Эллипс",
  arrow: "Стрелка",
  line: "Линия",
  image: "Подложка",
};
export type Kind = keyof typeof names;
export const tables: Kind[] = ["rect", "round", "square", "oval"],
  chairs: Kind[] = ["chair", "bar", "arm", "bench"],
  openings: Kind[] = ["door", "double", "window"];
export type Pt = { x: number; y: number };
export type Seat = Partial<Pt> & {
  angle?: number;
  labelAngle?: number;
  label?: string;
  type?: Kind;
  color?: string;
  hidden?: boolean;
};
export type Item = Pt & {
  id: string;
  k: Kind;
  w: number;
  h: number;
  r: number;
  fill: string;
  stroke: string;
  border: number;
  radius: number;
  label: string;
  labelAngle?: number;
  seatLabelAngle?: number;
  font: string;
  size: number;
  ink: string;
  bold: boolean;
  show: boolean;
  count: number;
  seat: Kind;
  seatColor: string;
  seatStroke: string;
  seatSize: number;
  gap: number;
  start: number;
  numbers: boolean;
  linked: boolean;
  scaleSeats: boolean;
  layout: string;
  offset: number;
  custom: Record<number, Seat>;
  curve: number;
  cap: "round" | "square" | "butt";
  locked: boolean;
  hidden: boolean;
  opacity: number;
  src?: string;
  flip?: boolean;
  side?: boolean;
  host?: string;
  t?: number;
};
export type Plan = { name: string; items: Item[] };
export const purple = "#7354ed",
  lav = "#e2dcff",
  peach = "#ffdfc3",
  mint = "#c7eddd",
  gray = "#525763";
export const rad = (a: number) => (a * Math.PI) / 180,
  turn = (x: number, y: number, a: number) => ({
    x: x * Math.cos(rad(a)) - y * Math.sin(rad(a)),
    y: x * Math.sin(rad(a)) + y * Math.cos(rad(a)),
  });
export const world = (o: Item, x: number, y: number) => {
  let p = turn(x, y, o.r);
  return { x: p.x + o.x, y: p.y + o.y };
};
export const local = (o: Item, p: Pt) => turn(p.x - o.x, p.y - o.y, -o.r);
export const dist = (p: Pt, q: Pt) => Math.hypot(p.x - q.x, p.y - q.y);
export const circ = (k: Kind) => k === "round" || k === "oval";
export const title = (o: Item) =>
  names[o.k] +
  (tables.includes(o.k) ? " стол" : "") +
  (o.k === "chair" || o.k === "bar" ? " стул" : "");
export function make(
  k: Kind,
  x = 0,
  y = 0,
  id = crypto.randomUUID() as string,
): Item {
  const [w, h] = {
    rect: [224, 116],
    round: [170, 170],
    square: [144, 144],
    oval: [248, 136],
    chair: [54, 54],
    bar: [48, 48],
    arm: [74, 68],
    bench: [184, 74],
    wall: [300, 16],
    window: [160, 18],
    door: [100, 16],
    double: [200, 16],
    plant: [116, 116],
    text: [200, 48],
    box: [200, 128],
    ellipse: [140, 140],
    arrow: [180, 8],
    line: [180, 6],
    image: [1200, 800],
  }[k];
  const fill = circ(k)
    ? peach
    : tables.includes(k)
      ? lav
      : k === "plant"
        ? "#71b68b"
        : chairs.includes(k)
          ? "#e2dcff"
          : k === "box" || k === "ellipse"
            ? mint
            : gray;
  const stroke = circ(k)
    ? "#de9359"
    : tables.includes(k) || chairs.includes(k)
      ? "#9684da"
      : k === "plant"
        ? "#35835b"
        : "#64748b";
  return {
    k,
    x,
    y,
    id,
    w,
    h,
    r: 0,
    fill,
    stroke,
    border: 2.5,
    radius: k === "square" ? 14 : 18,
    label: k === "text" ? "Текст" : "1",
    font: "Inter Variable",
    size: 34,
    ink: "#30303e",
    bold: true,
    show: true,
    count: k === "square" ? 4 : 6,
    seat: "chair",
    seatColor: fill,
    seatStroke: stroke,
    seatSize: 52,
    gap: 6,
    start: 1,
    numbers: false,
    linked: k === "round" || k === "square" || k === "image",
    scaleSeats: false,
    layout: "auto",
    offset: 0,
    custom: {},
    curve: 0,
    cap: "round",
    locked: k === "image",
    hidden: false,
    opacity: k === "image" ? 50 : 100,
  };
}
export function seats(o: Item) {
  let n = o.count,
    s = o.seatSize,
    a = o.w / 2,
    b = o.h / 2,
    d = o.gap + s * 0.43;
  const ends =
    o.layout === "long"
      ? 0
      : o.layout === "short"
        ? Math.floor(n / 2)
        : Math.min(Math.floor(n / 2), Math.round((n * b) / (2 * (a + b))));
  const counts = [
    Math.ceil((n - ends * 2) / 2),
    ends,
    Math.floor((n - ends * 2) / 2),
    ends,
  ];
  return Array.from({ length: n }, (_, i) => {
    let x = 0,
      y = 0,
      r = 0;
    if (circ(o.k) || o.layout === "circle") {
      r = (360 * i) / n + o.offset;
      x = (a + d) * Math.sin(rad(r));
      y = -(b + d) * Math.cos(rad(r));
    } else {
      let j = i,
        m = 0;
      while (m < 3 && j >= counts[m]) {
        j -= counts[m++];
      }
      r = m * 90;
      const p = turn(
        (((j + 0.5) / counts[m]) * 2 - 1) * (m % 2 ? b : a),
        -(m % 2 ? a : b) - d,
        r,
      );
      x = p.x;
      y = p.y;
    }
    const c = o.custom[i] || {};
    return {
      x: x + (c.x || 0),
      y: y + (c.y || 0),
      r: r + (c.angle || 0),
      k: c.type || o.seat,
      color: c.color || o.seatColor,
      label: c.label ?? String(i + o.start),
      labelAngle: c.labelAngle ?? o.seatLabelAngle ?? 0,
      hidden: c.hidden,
      i,
    };
  });
}
export function segment(a: Pt, b: Pt) {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    w: dist(a, b),
    r: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
  };
}
export function at(o: Item, t: number) {
  return {
    ...world(o, (t - 0.5) * o.w, 4 * o.curve * t * (1 - t)),
    r: o.r + (Math.atan2(4 * o.curve * (1 - 2 * t), o.w) * 180) / Math.PI,
  };
}
export function nearest(items: Item[], p: Pt, skip = "", tolerance = 32) {
  let best = tolerance,
    result: Partial<Item> = {};
  for (const o of items)
    if (o.k === "wall" && o.id !== skip && !o.hidden) {
      let t = Math.min(1, Math.max(0, local(o, p).x / o.w + 0.5));
      if (o.curve) {
        let l = Infinity;
        for (let i = 0; i <= 100; i++) {
          let d = dist(p, at(o, i / 100));
          if (d < l) {
            l = d;
            t = i / 100;
          }
        }
      }
      if (dist(p, at(o, 0)) <= tolerance) t = 0;
      else if (dist(p, at(o, 1)) <= tolerance) t = 1;
      let q = at(o, t),
        d = dist(p, q);
      if (d < best) {
        best = d;
        result = { ...q, t, host: o.id };
      }
    }
  return result;
}
export function initial(): Plan {
  const items: Item[] = [];
  function add(k: Kind, x: number, y: number, opt: Partial<Item> = {}) {
    items.push({ ...make(k, x, y, String(items.length)), ...opt });
  }
  const wall = (x: number, y: number, w: number, r = 0) =>
    add("wall", x, y, { w, r, h: 18, fill: "#494d59", cap: "square" });
  wall(800, 0, 1600);
  wall(0, 650, 1300, 90);
  wall(1600, 650, 1300, 90);
  wall(345, 1300, 690);
  wall(1255, 1300, 690);
  [310, 800, 1290].forEach((x) =>
    add("window", x, 0, { w: 284, host: "0", t: x / 1600 }),
  );
  [0, 1600].forEach((x, i) =>
    [395, 900].forEach((y) =>
      add("window", x, y, { r: 90, w: 254, host: String(i + 1), t: y / 1300 }),
    ),
  );
  add("double", 800, 1300, { w: 218 });
  [
    [80, 82],
    [1520, 82],
    [86, 1210],
    [1514, 1210],
  ].forEach(([x, y], i) => add("plant", x, y, { w: 143, h: 143, r: i * 44 }));
  [253, 618, 982, 1347].forEach((x, i) =>
    add("rect", x, 216, {
      w: 206,
      h: 128,
      count: 4,
      layout: "long",
      label: String(i + 1),
      seatSize: 60,
    }),
  );
  [300, 800, 1300].forEach((x, i) =>
    add("round", x, 622, {
      w: 208,
      h: 208,
      seatSize: 60,
      label: String(i + 5),
    }),
  );
  [375, 1225].forEach((x, i) =>
    add("rect", x, 1030, {
      w: 296,
      h: 146,
      count: 8,
      seatSize: 60,
      label: String(i + 8),
      fill: mint,
      stroke: "#63b499",
      seatColor: mint,
      seatStroke: "#63b499",
    }),
  );
  add("text", 800, 1110, {
    label: "Вход",
    size: 29,
    bold: false,
    ink: "#676977",
  });
  add("arrow", 800, 1034, { w: 68, h: 5, r: -90, fill: "#797c89" });
  return { name: "Основной зал", items };
}
