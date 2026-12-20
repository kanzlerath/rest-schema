"use client";
import { useState, useRef, useEffect } from "react";
import {
  ChevronDown,
  CloudCheck,
  Undo2,
  Redo2,
  Eye,
  EyeOff,
  Download,
  Search,
  Layers,
  LayoutGrid,
  ImagePlus,
  LockKeyhole,
  Unlock,
  MousePointer2,
  X,
  Menu,
  Settings2,
  FilePlus2,
  Upload,
  Pencil,
  SlidersHorizontal,
} from "lucide-react";
import Board, { Tool, updateItems } from "./Board";
import { chairFrame, duplicateChairs, moveChairs, rotateChairs } from "./chairSelection";
import Inspector, { ChairStyles } from "./Inspector";
import { Thumb } from "./art";
import {
  Kind,
  Item,
  Pt,
  Plan,
  initial,
  make,
  title,
  tables,
  chairs,
  names,
  nearest,
  openings,
} from "./model";
const groups: [string, Kind[]][] = [
  ["Столы", ["rect", "round", "square", "oval"]],
  ["Стулья", chairs],
  ["Конструкции", ["wall", "door", "window", "double"]],
  ["Декор и фигуры", ["plant", "text", "box", "ellipse", "arrow", "line"]],
];
const seed = initial(),
  selected = seed.items.find((i) => i.label === "6")!.id;
function nextLabel(items: Item[], k: Kind) {
  const list = items.filter((i) =>
    (tables.includes(k) ? tables : chairs).includes(i.k),
  );
  let n = 1;
  while (list.some((i) => i.label === String(n))) n++;
  return String(n);
}
export default function Page() {
  const [plan, P] = useState(seed),
    [ids, setIds] = useState<string[]>([selected]),
    [clipboard, setClipboard] = useState<Item[]>([]),
    pasteCount = useRef(0),
    [index, N] = useState(-1),
    [tool, T] = useState<Tool>("select"),
    [layers, L] = useState(false),
    [query, Q] = useState(""),
    [preview, V] = useState(false),
    [menu, M] = useState(""),
    [drawer, D] = useState(""),
    [status, S] = useState("Загрузка…"),
    [ready, R] = useState(false);
  const { items } = plan,
    id = ids[ids.length - 1],
    o = items.find((i) => i.id === id),
    svg = useRef<SVGSVGElement>(null),
    center = useRef({ x: 800, y: 650 }),
    image = useRef<HTMLInputElement>(null),
    file = useRef<HTMLInputElement>(null),
    past = useRef<Plan[]>([]),
    future = useRef<Plan[]>([]),
    key = useRef(""),
    queue = useRef(Promise.resolve()),
    changed = useRef(false);
  function select(id: string, i = -1) {
    setIds(id ? [id] : []);
    N(i);
  }
  function selectChairs(next: string[]) {
    setIds(next);
    N(-1);
  }
  const selectedChairs = items.filter(v =>
    ids.includes(v.id) && chairs.includes(v.k) && !v.locked && !v.hidden
  );
  const box = ids.length > 1 ? chairFrame(items, ids) : undefined;
  function rotateGroup(degrees: number) {
    if (box && Number.isFinite(degrees) && degrees % 360)
      commit({ ...plan, items: rotateChairs(items, box, degrees % 360) });
  }
  function copyChairs() {
    setClipboard(selectedChairs);
    pasteCount.current = 0;
  }
  function pasteChairs(source = clipboard, step = ++pasteCount.current) {
    if (!source.length) return;
    const copies = duplicateChairs(items, source, step);
    commit({ ...plan, items: [...items, ...copies] });
    selectChairs(copies.map(v => v.id));
    T("select");
    D("");
  }
  useEffect(() => {
    let active = true;
    const token = localStorage.getItem("plan-key") || crypto.randomUUID();
    key.current = token;
    localStorage.setItem("plan-key", token);
    fetch("/api/plan", { headers: { "x-plan": token } })
      .then((r) => r.json())
      .then((p) => {
        if (!active) return;
        if (p && !changed.current) {
          P(p);
          select(p.items.some((v: Item) => v.id === selected) ? selected : "");
        }
        R(true);
        S("Сохранено");
      })
      .catch(() => {
        if (active) S("Нет соединения");
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!ready || !changed.current) return;
    let active = true;
    S("Сохранение…");
    const timer = setTimeout(() => {
      queue.current = queue.current
        .then(async () => {
          const res = await fetch("/api/plan", {
            method: "PUT",
            headers: {
              "content-type": "application/json",
              "x-plan": key.current,
            },
            body: JSON.stringify(plan),
          });
          if (!res.ok) throw Error();
          if (active) S("Сохранено");
        })
        .catch(() => {
          if (active) S("Ошибка сохранения");
        });
    }, 380);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [plan, ready]);
  function commit(p: Plan, live = false) {
    if (!live) {
      past.current = [...past.current.slice(-79), plan];
      future.current = [];
    }
    changed.current = true;
    P(p);
  }
  function change(v: Item, patch: Partial<Item>) {
    if (ids.length > 1 && (patch.locked || patch.hidden))
      selectChairs(ids.filter(id => id !== v.id));
    commit({ ...plan, items: updateItems(items, v, patch) });
  }
  function undo(redo = false) {
    const a = redo ? future : past,
      b = redo ? past : future;
    const p = a.current.pop();
    if (p) {
      b.current.push(plan);
      P(p);
      if (ids.length > 1) select("");
      else N(-1);
    }
  }
  function add(v: Item) {
    commit({ ...plan, items: v.k === "image" ? [v, ...items] : [...items, v] });
    select(v.id);
    T("select");
    D("");
  }
  function insert(k: Kind, p: Pt) {
    const v = make(k, p.x, p.y);
    if (tables.includes(k) || chairs.includes(k)) v.label = nextLabel(items, k);
    if (openings.includes(k)) Object.assign(v, nearest(items, p));
    add(v);
  }
  function action(s: string) {
    if (!o) return;
    if (s === "copy") {
      if (selectedChairs.length) return pasteChairs(selectedChairs, 1);
      add({
        ...o,
        id: crypto.randomUUID(),
        host: undefined,
        x: o.x + 70,
        y: o.y + 70,
        label:
          tables.includes(o.k) || chairs.includes(o.k)
            ? nextLabel(items, o.k)
            : o.label,
      });
      return;
    }
    if (s === "delete" && ids.length > 1) {
      commit({ ...plan, items: items.filter(v => !ids.includes(v.id)) });
      select("");
      return;
    }
    let arr = items.filter((v) => v !== o);
    if (s === "up") arr.push(o);
    if (s === "down") arr.unshift(o);
    if (s === "delete") select("");
    commit({ ...plan, items: arr });
  }
  useEffect(() => {
    function keydown(e: KeyboardEvent) {
      if (
        (e.target as HTMLElement).isContentEditable ||
        ["INPUT", "SELECT", "TEXTAREA"].includes(
          (e.target as HTMLElement).tagName,
        )
      )
        return;
      const k = e.key.toLowerCase();
      if (k === "escape") {
        M("");
        D("");
        T("select");
        if (preview) V(false);
        else select("");
      }
      if (preview) return;
      if (e.ctrlKey || e.metaKey) {
        const key = e.code || "Key" + k.toUpperCase();
        if (!e.shiftKey && !e.altKey && key === "KeyC" && selectedChairs.length && !window.getSelection()?.toString()) {
          e.preventDefault();
          copyChairs();
        }
        if (!e.shiftKey && !e.altKey && key === "KeyV" && clipboard.length) {
          e.preventDefault();
          pasteChairs();
        }
        if (key === "KeyZ" || key === "KeyY") {
          e.preventDefault();
          undo(key === "KeyY" || e.shiftKey);
        }
        if (key === "KeyD") {
          e.preventDefault();
          action("copy");
        }
        return;
      }
      if (k === "delete" || k === "backspace") {
        e.preventDefault();
        if (o && !o.locked) action("delete");
      }
      if (k === "enter") T("select");
      if (k === "v") T("select");
      if (k === "h") T("hand");
      if (k === "w") T("wall");
      if (k === "t") T("text");
      if (o && !o.locked && k.startsWith("arrow")) {
        e.preventDefault();
        const n = e.shiftKey ? 10 : 1;
        const x = k === "arrowright" ? n : k === "arrowleft" ? -n : 0;
        const y = k === "arrowup" ? -n : k === "arrowdown" ? n : 0;
        if (ids.length > 1) commit({ ...plan, items: moveChairs(items, ids, x, y) });
        else change(o, { x: o.x + x, y: o.y + y, host: undefined });
      }
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });
  async function load(f?: File, project = false) {
    if (!f) return;
    try {
      if (project) {
        const p = JSON.parse(await f.text());
        if (
          typeof p.name !== "string" ||
          !Array.isArray(p.items) ||
          !p.items.every(
            (i: Item) =>
              Object.hasOwn(names, i.k) &&
              Number.isFinite(i.x) &&
              Number.isFinite(i.y) &&
              (!i.src || /^data:image\/(jpeg|png|webp);base64,/.test(i.src)),
          )
        )
          throw Error();
        commit({
          ...p,
          items: p.items.map((i: Item) => ({ ...make(i.k), ...i })),
        });
        select("");
        return;
      }
      const img = await createImageBitmap(f);
      const canvas = document.createElement("canvas");
      const ratio = Math.min(1, 2600 / Math.max(img.width, img.height));
      canvas.width = img.width * ratio;
      canvas.height = img.height * ratio;
      canvas
        .getContext("2d")!
        .drawImage(img, 0, 0, canvas.width, canvas.height);
      add({
        ...make("image", center.current.x, center.current.y),
        w: 1600,
        h: (1600 * img.height) / img.width,
        src: canvas.toDataURL("image/png"),
      });
      img.close();
    } catch {
      alert("Не удалось открыть файл. Проверьте формат.");
    }
  }
  async function download(ext: string) {
    M("");
    function save(blob: Blob) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = plan.name + "." + ext;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }
    if (ext === "json") {
      save(new Blob([JSON.stringify(plan)], { type: "application/json" }));
      return;
    }
    const g = svg.current!.querySelector<SVGGElement>("#drawing")!,
      b = g.getBBox(),
      w = b.width + 160,
      h = b.height + 160;
    const clone = g.cloneNode(true) as SVGGElement;
    clone
      .querySelectorAll('rect[stroke="#7354ed"][width="118"]')
      .forEach((r) => r.remove());
    const s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${b.x - 80} ${b.y - 80} ${w} ${h}"><rect x="${b.x - 80}" y="${b.y - 80}" width="100%" height="100%" fill="white"/>${new XMLSerializer().serializeToString(clone)}</svg>`;
    const blob = new Blob([s], { type: "image/svg+xml" });
    if (ext === "svg") {
      save(blob);
      return;
    }
    const img = new Image();
    img.src = URL.createObjectURL(blob);
    await img.decode();
    const c = document.createElement("canvas"),
      f = Math.min(2, 5000 / Math.max(w, h));
    c.width = w * f;
    c.height = h * f;
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    c.toBlob((b) => b && save(b));
    URL.revokeObjectURL(img.src);
  }
  const count = items.filter((v) => tables.includes(v.k)).length;
  return (
    <main
      className={preview ? "preview" : ""}
      onPointerDown={(e) => {
        if (!(e.target as Element).closest(".dropdown")) M("");
      }}
    >
      <header>
        <div className="brand">
          <svg viewBox="0 0 36 36">
            <rect width="36" height="36" rx="10" fill="#7254ec" />
            <path
              d="M8 9 H28 V27 H21 M15 27 H8 Z M18 9 V17 H28 M8 21 H13"
              stroke="white"
              strokeWidth="2.6"
              fill="none"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>
          Планеро
        </div>
        <i />
        <div className="dropdown">
          <button
            className="plan"
            onClick={() => M(menu === "name" ? "" : "name")}
          >
            {plan.name}
            <ChevronDown />
          </button>
          {menu === "name" && (
            <div className="popup">
              <button
                onClick={() => {
                  const name = prompt("Название зала", plan.name)?.trim();
                  if (name) commit({ ...plan, name });
                  M("");
                }}
              >
                <Pencil />
                Переименовать
              </button>
              <button
                onClick={() => {
                  file.current?.click();
                  M("");
                }}
              >
                <Upload />
                Открыть JSON
              </button>
              <button
                onClick={() => {
                  if (
                    confirm(
                      "Очистить текущую схему? Сначала экспортируйте её, если нужна копия.",
                    )
                  ) {
                    commit({ name: "Новый зал", items: [] });
                    select("");
                  }
                  M("");
                }}
              >
                <FilePlus2 />
                Новая схема
              </button>
              <button
                onClick={() => {
                  commit(initial());
                  select(selected);
                  M("");
                }}
              >
                Загрузить пример
              </button>
            </div>
          )}
        </div>
        <div className="status">
          <CloudCheck />
          {status}
        </div>
        <span />
        {!preview && (
          <div className="history">
            <button
              title="Отменить (Ctrl+Z)"
              disabled={!past.current.length}
              onClick={() => undo()}
            >
              <Undo2 />
            </button>
            <button
              title="Повторить (Ctrl+Y)"
              disabled={!future.current.length}
              onClick={() => undo(true)}
            >
              <Redo2 />
            </button>
          </div>
        )}
        <button
          className="outline previewBtn"
          title="Просмотр"
          onClick={() => {
            V(!preview);
            T("select");
            D("");
          }}
        >
          {preview ? <X /> : <Eye />}
          <em>{preview ? "В редактор" : "Просмотр"}</em>
        </button>
        <div className="dropdown">
          <button
            className="primary"
            onClick={() => M(menu === "export" ? "" : "export")}
          >
            <Download />
            <em>Экспорт</em>
            <ChevronDown size={15} />
          </button>
          {menu === "export" && (
            <div className="popup right">
              <button onClick={() => download("png")}>Изображение PNG</button>
              <button onClick={() => download("svg")}>
                Векторная схема SVG
              </button>
              <button onClick={() => download("json")}>Проект JSON</button>
            </div>
          )}
        </div>
      </header>
      <div className="workspace">
        <aside className={"left " + (drawer === "left" ? "show" : "")}>
          <div className="tabs">
            <button
              className={!layers ? "current" : ""}
              onClick={() => L(false)}
            >
              <LayoutGrid />
              Элементы
            </button>
            <button className={layers ? "current" : ""} onClick={() => L(true)}>
              <Layers />
              Слои
            </button>
          </div>
          {layers ? (
            <div className="scroll layers">
              {[...items].reverse().map((v) => (
                <div
                  className={ids.includes(v.id) ? "layer focused" : "layer"}
                  key={v.id}
                >
                  <button
                    onClick={() => {
                      select(v.id);
                      T("select");
                      D("");
                    }}
                  >
                    {title(v)}{" "}
                    {(tables.includes(v.k) ||
                      chairs.includes(v.k) ||
                      v.k === "text") &&
                      v.label}
                  </button>
                  <button onClick={() => change(v, { locked: !v.locked })}>
                    {v.locked ? <LockKeyhole /> : <Unlock />}
                  </button>
                  <button onClick={() => change(v, { hidden: !v.hidden })}>
                    {v.hidden ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="search">
                <Search />
                <input
                  value={query}
                  placeholder="Поиск элементов"
                  onChange={(e) => Q(e.target.value)}
                />
                {query && (
                  <button onClick={() => Q("")}>
                    <X />
                  </button>
                )}
              </div>
              <div className="scroll catalog">
                {groups.map(([label, arr]) => {
                  const filtered = arr.filter((k) =>
                    (label + " " + names[k])
                      .toLowerCase()
                      .includes(query.trim().toLowerCase()),
                  );
                  return (
                    filtered.length > 0 && (
                      <details key={label} open>
                        <summary>
                          {label}
                          <ChevronDown size={16} />
                        </summary>
                        <div className="tiles">
                          {filtered.map((k) => (
                            <button
                              className="tile"
                              key={k}
                              draggable
                              onDragStart={(e) =>
                                e.dataTransfer.setData("kind", k)
                              }
                              onClick={() => {
                                if (["wall", "line", "arrow"].includes(k)) {
                                  T(k);
                                  select("");
                                  D("");
                                } else insert(k, center.current);
                              }}
                            >
                              <Thumb k={k} />
                              {names[k]}
                            </button>
                          ))}
                        </div>
                      </details>
                    )
                  );
                })}
                <button
                  className="outline upload"
                  onClick={() => image.current?.click()}
                >
                  <ImagePlus />
                  Добавить подложку
                </button>
              </div>
            </>
          )}
        </aside>
        <Board
          {...{ items, o, select, selectChairs, ids, box, index, tool, preview, insert, center, svg }}
          upload={() => image.current?.click()}
          setTool={T}
          commit={(items, live) => commit({ ...plan, items }, live)}
        />
        <aside className={"inspector " + (drawer === "right" ? "show" : "")}>
          {ids.length > 1 ? (
            <>
              <div className="sideHead"><strong>Выбрано стульев · {ids.length}</strong></div>
              <div className="scroll">
                {box && (
                  <ChairStyles key={ids.join(",")} selection={selectedChairs} apply={patch => {
                    commit({ ...plan, items: items.map(v => box.members.has(v.id)
                      ? { ...v, ...(typeof patch === "function" ? patch(v) : patch) }
                      : v) });
                  }} />
                )}
                <details open>
                  <summary>Поворот группы<ChevronDown size={16} /></summary>
                  <form key={ids.join(",")} onSubmit={e => {
                    e.preventDefault();
                    const field = e.currentTarget.elements.namedItem("degrees") as HTMLInputElement;
                    rotateGroup(field.valueAsNumber);
                    field.select();
                  }}>
                    <label>Повернуть на, °
                      <input type="number" name="degrees" step="any" required defaultValue="15"
                        style={{ width: 86 }} />
                    </label>
                    <button type="submit" className="outline">Повернуть</button>
                  </form>
                  <div className="pair">
                    <button className="outline" onClick={() => rotateGroup(-90)}>↶ −90°</button>
                    <button className="outline" onClick={() => rotateGroup(90)}>↷ +90°</button>
                  </div>
                  <p className="tip">Тяните за ручку над рамкой. Удерживайте Shift для шага 15°.</p>
                </details>
                <button className="outline" onClick={copyChairs}>Копировать</button>
                {clipboard.length > 0 && (
                  <button className="outline" onClick={() => pasteChairs()}>Вставить · {clipboard.length}</button>
                )}
                <button className="outline" onClick={() => action("copy")}>Дублировать</button>
                <button className="outline" onClick={() => action("delete")}>Удалить выбранные</button>
                <button className="outline" onClick={() => select("")}>Снять выделение</button>
                <p className="tip">Shift + клик добавляет или убирает стул. Перетащите любой выбранный стул, чтобы переместить все.</p>
              </div>
            </>
          ) : o ? (
            <Inspector
              key={o.id}
              o={o}
              index={index}
              setIndex={N}
              action={action}
              change={(p) => change(o, p)}
              wallCount={items.filter(v => v.k === "wall" && !v.locked).length}
              applyWalls={(patch) => commit({ ...plan, items: items.map(v => v.k === "wall" && !v.locked ? { ...v, ...patch } : v) })}
            />
          ) : (
            <>
              <div className="sideHead">
                <strong>Свойства</strong>
              </div>
              <div className="empty">
                <MousePointer2 />
                <b>
                  {tool === "wall" ? "Построение стен" : "Выберите элемент"}
                </b>
                <p>
                  {tool === "wall"
                    ? "Щёлкайте по углам помещения. Замкните контур или нажмите Esc. Для изгиба перетащите центральную точку выбранной стены."
                    : "Нажмите на объект на схеме или выберите его в слоях, чтобы изменить свойства."}
                </p>
                {clipboard.length > 0 && (
                  <button className="outline" onClick={() => pasteChairs()}>Вставить · {clipboard.length}</button>
                )}
                {count > 0 && (
                  <button
                    className="outline"
                    onClick={() => {
                      let n = 1;
                      commit({
                        ...plan,
                        items: items.map((i) =>
                          tables.includes(i.k)
                            ? { ...i, label: String(n++) }
                            : i,
                        ),
                      });
                    }}
                  >
                    Перенумеровать столы
                  </button>
                )}
                <button
                  className="outline"
                  onClick={() => image.current?.click()}
                >
                  <ImagePlus />
                  Загрузить подложку
                </button>
              </div>
            </>
          )}
        </aside>
        {!preview && (
          <>
            <button
              className="mobile ml"
              onClick={() => D(drawer === "left" ? "" : "left")}
            >
              {drawer === "left" ? <X /> : <Menu />}
            </button>
            <button
              className="mobile mr"
              onClick={() => D(drawer === "right" ? "" : "right")}
            >
              {drawer === "right" ? <X /> : <SlidersHorizontal />}
            </button>
          </>
        )}
      </div>
      <input
        hidden
        type="file"
        ref={image}
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => {
          load(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        hidden
        type="file"
        ref={file}
        accept=".json"
        onChange={(e) => {
          load(e.target.files?.[0], true);
          e.target.value = "";
        }}
      />
    </main>
  );
}
