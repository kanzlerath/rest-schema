import { useState } from "react";
import {
  ChevronDown,
  Copy,
  Trash2,
  RotateCw,
  Minus,
  Plus,
  LockKeyhole,
  Unlock,
  ArrowUpToLine,
  ArrowDownToLine,
  Eye,
  EyeOff,
  Check,
  SlidersHorizontal,
  Link,
  Unlink,
} from "lucide-react";
import {
  Kind,
  Item,
  Seat,
  names,
  chairs,
  tables,
  title,
  circ,
  openings,
  lav,
  mint,
  peach,
} from "./model";
import { Thumb } from "./art";
const fonts = {
  "Inter Variable": "Inter",
  Arial: "Arial",
  Georgia: "Georgia",
  "Times New Roman": "Times New Roman",
  "Courier New": "Courier New",
  Verdana: "Verdana",
};
const palette = [
  lav,
  peach,
  mint,
  "#cfe4ff",
  "#ffd6e3",
  "#ffe999",
  "#ffffff",
  "#dedfe6",
  "#515462",
];
function Group({
  label,
  children,
  closed = false,
}: {
  label: string;
  children: React.ReactNode;
  closed?: boolean;
}) {
  return (
    <details open={!closed}>
      <summary>
        {label}
        <ChevronDown size={16} />
      </summary>
      {children}
    </details>
  );
}
function Num({
  v,
  on,
  min = -10000,
  max = 10000,
  unit = "",
  prefix,
  commitOnBlur = false,
}: {
  commitOnBlur?: boolean;
  v: number | undefined;
  on: (v: number) => void;
  min?: number;
  max?: number;
  unit?: string;
  prefix?: React.ReactNode;
}) {
  const [draft, set] = useState<string | null>(null);
  return (
    <div className="field">
      {prefix}
      <input
        type="number"
        value={draft ?? (v === undefined ? "" : Math.round(v * 10) / 10)}
        placeholder={v === undefined ? "Разные" : undefined}
        min={min}
        max={max}
        onChange={(e) => {
          const s = e.target.value;
          set(s);
          if (!commitOnBlur && s && +s >= min && +s <= max) on(+s);
        }}
        onBlur={() => {
          if (commitOnBlur && draft && +draft >= min && +draft <= max && +draft !== v)
            on(+draft);
          set(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
      {unit}
    </div>
  );
}
function Toggle({ v, on }: { v: boolean; on: () => void }) {
  return (
    <button
      className={"switch " + (v ? "yes" : "")}
      role="switch"
      aria-checked={v}
      onClick={on}
    >
      <i />
    </button>
  );
}
function Pick({
  v,
  on,
  list,
}: {
  v: string | undefined;
  on: (s: string) => void;
  list: Record<string, string>;
}) {
  return (
    <div className="pick">
      <select value={v ?? ""} onChange={(e) => on(e.target.value)}>
        {v === undefined && <option disabled value="">Разные</option>}
        {Object.entries(list).map(([k, s]) => (
          <option key={k} value={k}>
            {s}
          </option>
        ))}
      </select>
      <ChevronDown size={15} />
    </div>
  );
}
function Color({
  label,
  v,
  on,
}: {
  label: string;
  v: string | undefined;
  on: (s: string) => void;
}) {
  return (
    <div className="colors">
      <label>
        {label}
        <span>
          <input type="color" aria-label={label} value={v ?? "#808080"} onChange={(e) => on(e.target.value)} />
          {v?.toUpperCase() ?? "Разные"}
        </span>
      </label>
      <section>
        {palette.map((c) => (
          <button
            key={c}
            title={c}
            style={{ background: c }}
            className={c === v ? "chosen" : ""}
            onClick={() => on(c)}
          >
            {c === v && <Check size={14} />}
          </button>
        ))}
      </section>
    </div>
  );
}
const opts = (arr: Kind[]) => Object.fromEntries(arr.map((k) => [k, names[k]]));
export function ChairStyles({ selection, apply }: {
  selection: Item[];
  apply: (patch: Partial<Item> | ((v: Item) => Partial<Item>)) => void;
}) {
  function common<K extends keyof Item>(key: K): Item[K] | undefined {
    const first = selection[0][key];
    return selection.every(v => v[key] === first) ? first : undefined;
  }
  const angle = selection[0].labelAngle ?? 0;
  const linked = common("linked");
  function dimension(key: "w" | "h", value: number) {
    apply(v => {
      const scale = value / v[key];
      return v.linked ? { w: v.w * scale, h: v.h * scale } : { [key]: value };
    });
  }
  function flag(label: string, key: "bold" | "show" | "linked") {
    const value = common(key);
    return (
      <label>
        {label}
        {value === undefined ? (
          <Pick v={undefined} list={{ yes: "Да", no: "Нет" }}
            on={s => apply({ [key]: s === "yes" })} />
        ) : (
          <Toggle v={value} on={() => apply({ [key]: !value })} />
        )}
      </label>
    );
  }
  return (
    <>
      <Group label="Оформление">
        <Color label="Заливка" v={common("fill")} on={fill => apply({ fill })} />
        <Color label="Обводка" v={common("stroke")} on={stroke => apply({ stroke })} />
        <label>Непрозрачность
          <Num commitOnBlur min={0} max={100} unit="%" v={common("opacity")}
            on={opacity => apply({ opacity })} />
        </label>
      </Group>
      <Group label="Номера" closed>
        {flag("Показывать номера", "show")}
        <Color label="Цвет текста" v={common("ink")} on={ink => apply({ ink })} />
        <Pick list={fonts} v={common("font")} on={font => apply({ font })} />
        <label>Размер шрифта
          <Num commitOnBlur min={1} max={500} unit="см" v={common("size")} on={size => apply({ size })} />
        </label>
        {flag("Жирный", "bold")}
        <label>Поворот номера
          <Num commitOnBlur unit="°" on={labelAngle => apply({ labelAngle })}
            v={selection.every(v => (v.labelAngle ?? 0) === angle) ? angle : undefined} />
        </label>
      </Group>
      <Group label="Тип и размер" closed>
        <label>Тип стула
          <Pick list={opts(chairs)} v={common("k")} on={k => apply({ k: k as Kind })} />
        </label>
        {flag("Сохранять пропорции", "linked")}
        <div className="pair">
          <div>Ширина<Num commitOnBlur min={1} unit="см" v={common("w")} on={w => dimension("w", w)} /></div>
          <div>Высота<Num commitOnBlur min={1} unit="см" v={common("h")} on={h => dimension("h", h)} /></div>
        </div>
        {linked === undefined && <p className="tip">У каждого стула своя настройка пропорций.</p>}
      </Group>
    </>
  );
}

export default function Inspector({
  o,
  change,
  action,
  index,
  setIndex,
  wallCount,
  applyWalls,
}: {
  o: Item;
  change: (p: Partial<Item>) => void;
  action: (s: string) => void;
  index: number;
  setIndex: (n: number) => void;
  wallCount: number;
  applyWalls: (patch: Partial<Item>) => void;
}) {
  const link = o.linked;
  const k = o.k,
    table = tables.includes(k),
    chair = chairs.includes(k),
    line = ["wall", "line", "arrow"].includes(k),
    shape = ["box", "ellipse"].includes(k),
    opening = openings.includes(k),
    c = o.custom[index] || {},
    individual = table && index >= 0;
  function seat(p: Seat) {
    change({ custom: { ...o.custom, [index]: { ...c, ...p } } });
  }
  const flag = (s: string, key: "numbers" | "scaleSeats" | "flip" | "side") => (
    <label>
      {s}
      <Toggle v={!!o[key]} on={() => change({ [key]: !o[key] })} />
    </label>
  );
  const dimension = (key: "w" | "h", v: number) => {
    const f = v / o[key];
    change({
      [key]: v,
      ...(link ? { w: o.w * f, h: o.h * f } : {}),
      ...(table && o.scaleSeats
        ? { seatSize: Math.max(5, Math.min(500, o.seatSize * f)) }
        : {}),
    });
  };
  const num = (
    key:
      | "r"
      | "x"
      | "y"
      | "gap"
      | "seatSize"
      | "curve"
      | "offset"
      | "radius"
      | "border"
      | "size"
      | "opacity"
      | "start",
    min = -10000,
    max = 10000,
    unit = "см",
    prefix?: React.ReactNode,
  ) => (
    <Num
      v={o[key]}
      on={(v) =>
        change({
          [key]: v,
          ...(opening && ["x", "y", "r"].includes(key)
            ? { host: undefined }
            : {}),
        })
      }
      min={min}
      max={max}
      unit={unit}
      prefix={prefix}
    />
  );
  return (
    <>
      <div className="sideHead">
        <strong>Свойства</strong>
        <span />
        <button title="Дублировать" onClick={() => action("copy")}>
          <Copy />
        </button>
        <button title="Удалить" onClick={() => action("delete")}>
          <Trash2 />
        </button>
      </div>
      <div className="scroll">
        {k === "image" && o.locked && (
          <p className="tip">
            Подложка закреплена. Нажмите на замок, чтобы перетаскивать её.
          </p>
        )}
        <div className="identity">
          <div className="mini">
            <Thumb k={k} />
          </div>
          <b>{title(o)}</b>
          <button
            title={o.locked ? "Разблокировать" : "Закрепить"}
            onClick={() => change({ locked: !o.locked })}
          >
            {o.locked ? <LockKeyhole /> : <Unlock />}
          </button>
        </div>
        {individual ? (
          <>
            <button className="back" onClick={() => setIndex(-1)}>
              ← К настройкам стола
            </button>
            <Group label={"Стул " + (index + 1)}>
              <Pick
                list={opts(chairs)}
                v={c.type || o.seat}
                on={(type) => seat({ type: type as Kind })}
              />
              <label>
                Номер стула
                <input
                  className="short"
                  value={c.label ?? String(index + o.start)}
                  onChange={(e) => {
                    change({
                      numbers: true,
                      custom: {
                        ...o.custom,
                        [index]: { ...c, label: e.target.value },
                      },
                    });
                  }}
                />
              </label>
              <label>
                Поворот
                <Num
                  v={c.angle || 0}
                  on={(angle) => seat({ angle })}
                  unit="°"
                />
              </label>
              <label>
                Поворот номера
                <Num v={c.labelAngle ?? o.seatLabelAngle ?? 0} on={(labelAngle) => seat({ labelAngle })} unit="°" />
              </label>
              <div className="pair">
                <Num prefix="ΔX" v={c.x || 0} on={(x) => seat({ x })} />
                <Num prefix="ΔY" v={c.y || 0} on={(y) => seat({ y })} />
              </div>
              <Color
                label="Сиденье"
                v={c.color || o.seatColor}
                on={(color) => seat({ color })}
              />
              <label>
                Показывать
                <Toggle v={!c.hidden} on={() => seat({ hidden: !c.hidden })} />
              </label>
              <button
                className="outline"
                onClick={() => change({ custom: { ...o.custom, [index]: {} } })}
              >
                Сбросить изменения
              </button>
            </Group>
          </>
        ) : (
          <>
            {(table || chair || k === "text") && (
              <div className="number">
                {k === "text" ? "Текст" : table ? "Номер стола" : "Номер стула"}
                <div className="field">
                  <input
                    value={o.label}
                    onChange={(e) => change({ label: e.target.value })}
                  />
                  {k !== "text" && (
                    <button
                      title="Видимость номера"
                      onClick={() => change({ show: !o.show })}
                    >
                      {o.show ? <Eye /> : <EyeOff />}
                    </button>
                  )}
                </div>
              </div>
            )}
            <Group label="Размер и положение">
              {k !== "text" && (
                <>
                  <div className="dims">
                    <div>
                      {line ? "Длина" : "Ширина"}
                      <Num
                        v={o.w}
                        on={(v) => dimension("w", v)}
                        min={1}
                        unit="см"
                      />
                    </div>
                    <button
                      title="Сохранять пропорции"
                      className={link ? "linked" : ""}
                      onClick={() => change({ linked: !link })}
                    >
                      {link ? <Link /> : <Unlink />}
                    </button>
                    <div>
                      {line || opening ? "Толщина" : "Высота"}
                      <Num
                        v={o.h}
                        on={(v) => dimension("h", v)}
                        min={1}
                        unit="см"
                      />
                    </div>
                  </div>
                </>
              )}
              <label>
                Поворот
                <div className="row">
                  {num("r", -3600, 3600, "°")}
                  <button
                    className="sq"
                    title="Повернуть на 90°"
                    onClick={() =>
                      change({ r: (o.r + 90) % 360, host: undefined })
                    }
                  >
                    <RotateCw />
                  </button>
                </div>
              </label>
              <div className="pair">
                {num("x", -10000, 10000, "", "X")}
                {num("y", -10000, 10000, "", "Y")}
              </div>
            </Group>
            {k === "wall" && (
              <Group label="Все стены">
                <p>Применить свойства выбранной стены к {wallCount} незаблокированным стенам.</p>
                <button className="outline" onClick={() => applyWalls({ h: o.h })}>Применить толщину ко всем</button>
                <button className="outline" onClick={() => applyWalls({ fill: o.fill, cap: o.cap })}>Применить цвет и концы ко всем</button>
                <button className="outline" onClick={() => applyWalls({ h: o.h, fill: o.fill, cap: o.cap })}>Применить всё оформление</button>
              </Group>
            )}
            {table && (
              <Group label="Стулья">
                <label>
                  Количество
                  <div className="counter">
                    <button
                      onClick={() =>
                        change({ count: Math.max(0, o.count - 1) })
                      }
                    >
                      <Minus />
                    </button>
                    {o.count}
                    <button
                      onClick={() =>
                        change({ count: Math.min(100, o.count + 1) })
                      }
                    >
                      <Plus />
                    </button>
                  </div>
                </label>
                <label>
                  Тип стула
                  <Pick
                    list={opts(chairs)}
                    v={o.seat}
                    on={(seat) => change({ seat: seat as Kind })}
                  />
                </label>
                {flag("Нумерация стульев", "numbers")}
                {o.numbers && (
                  <>
                    <label>Начать с{num("start", 0, 9999, "")}</label>
                    <label>Поворот номеров стульев<Num v={o.seatLabelAngle ?? 0} on={(seatLabelAngle) => change({ seatLabelAngle })} unit="°" /></label>
                  </>
                )}
              </Group>
            )}
            {k !== "image" && k !== "text" && (
              <Group label="Оформление">
                <Color
                  label={
                    table
                      ? "Цвет стола"
                      : line || opening
                        ? "Цвет линии"
                        : "Заливка"
                  }
                  v={o.fill}
                  on={(fill) => change({ fill })}
                />
                {table && (
                  <Color
                    label="Цвет стульев"
                    v={o.seatColor}
                    on={(seatColor) => change({ seatColor })}
                  />
                )}
                {!line && !opening && (
                  <Color
                    label="Обводка"
                    v={o.stroke}
                    on={(stroke) => change({ stroke })}
                  />
                )}
                {table && (
                  <Color
                    label="Контур стульев"
                    v={o.seatStroke}
                    on={(seatStroke) => change({ seatStroke })}
                  />
                )}
                {(table || shape) && (
                  <label>Толщина обводки{num("border", 0, 100)}</label>
                )}
                {(k === "box" || (table && !circ(k))) && (
                  <label>Скругление{num("radius", 0)}</label>
                )}
                {line && (
                  <>
                    <label>Изгиб{num("curve")}</label>
                    <Pick
                      list={{
                        round: "Круглые концы",
                        square: "Квадратные концы",
                        butt: "Ровный срез",
                      }}
                      v={o.cap}
                      on={(cap) => change({ cap: cap as Item["cap"] })}
                    />
                  </>
                )}
                {opening && k !== "window" && (
                  <>
                    {flag("Отразить дверь", "flip")}
                    {flag("Открывать наружу", "side")}
                  </>
                )}
              </Group>
            )}
            {table && (
              <Group label="Рассадка и масштаб">
                {!circ(k) && (
                  <Pick
                    list={{
                      auto: "По периметру",
                      long: "Сверху и снизу",
                      short: "По бокам",
                      circle: "По кругу",
                    }}
                    v={o.layout}
                    on={(layout) => change({ layout })}
                  />
                )}
                {(circ(k) || o.layout === "circle") && (
                  <label>Сдвиг по кругу{num("offset", -360, 360, "°")}</label>
                )}
                <label>Размер стула{num("seatSize", 5, 500)}</label>
                <label>Отступ{num("gap")}</label>
                {flag("Масштаб со столом", "scaleSeats")}
                <Pick
                  list={{
                    "-1": "Настроить отдельный стул",
                    ...Object.fromEntries(
                      Array.from({ length: o.count }, (_, i) => [
                        i,
                        "Стул " + (i + 1),
                      ]),
                    ),
                  }}
                  v="-1"
                  on={(s) => setIndex(+s)}
                />
                <button
                  className="outline"
                  onClick={() => change({ custom: {} })}
                >
                  Сбросить рассадку
                </button>
              </Group>
            )}
            {(table || chair || k === "text") && (
              <Group label="Шрифт">
                {k !== "text" && <label>Поворот номера<Num v={o.labelAngle ?? 0} on={(labelAngle) => change({ labelAngle })} unit="°" /></label>}
                <Pick
                  v={o.font}
                  list={fonts}
                  on={(font) => change({ font })}
                />
                <label>Размер{num("size", 1, 500)}</label>
                <label>
                  Жирный
                  <Toggle v={o.bold} on={() => change({ bold: !o.bold })} />
                </label>
                <Color
                  label="Цвет текста"
                  v={o.ink}
                  on={(ink) => change({ ink })}
                />
              </Group>
            )}
            <Group label="Слой">
              <label>Непрозрачность{num("opacity", 0, 100, "%")}</label>
              <div className="pair">
                <button className="outline" onClick={() => action("up")}>
                  <ArrowUpToLine />
                  Вперёд
                </button>
                <button className="outline" onClick={() => action("down")}>
                  <ArrowDownToLine />
                  Назад
                </button>
              </div>
            </Group>
          </>
        )}
      </div>
    </>
  );
}
