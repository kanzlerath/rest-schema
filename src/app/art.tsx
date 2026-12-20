import {
  Item,
  Kind,
  chairs,
  tables,
  circ,
  seats,
  make,
  purple,
  openings,
} from "./model";
import type { PointerEvent as PE } from "react";
export function Chair({
  k,
  c,
  s,
  label,
  ink,
  font,
  size,
  labelAngle = 0,
  bold,
}: {
  k: Kind;
  c: string;
  s: string;
  label?: string;
  ink?: string;
  font?: string;
  size?: number;
  labelAngle?: number;
  bold?: boolean;
}) {
  return (
    <g stroke={s} fill={c} strokeWidth={4} strokeLinejoin="round">
      {k === "bar" ? (
        <>
          <circle r={47} />
          <circle r={36} fill="white" fillOpacity={0.4} />
        </>
      ) : (
        <>
          <rect x={-44} y={-40} width={88} height={84} rx={18} />
          <rect
            x={-41}
            y={-35}
            width={82}
            height={76}
            rx={16}
            fill="white"
            stroke="none"
            opacity={0.42}
          />
          <path d="M-47 -8 Q-49 -46 -28 -47 Q0 -51 28 -47 Q49 -46 47 -8 L36 -8 Q36 -32 24 -32 H-24 Q-36 -32 -36 -8 Z" />
          {(k === "arm" || k === "bench") && (
            <>
              {[-45, 28].map((x) => (
                <rect key={x} x={x} y={-24} width={17} height={65} rx={7} />
              ))}
              {k === "bench" && <path d="M0 -30 V44" />}
            </>
          )}
        </>
      )}
      {label && (
        <text
          y={6}
          transform={`rotate(${labelAngle} 0 6)`}
          textAnchor="middle"
          dominantBaseline="central"
          fill={ink}
          fontFamily={font}
          fontSize={size}
          fontWeight={bold === undefined ? undefined : bold ? 650 : 400}
          stroke="none"
        >
          {label}
        </text>
      )}
    </g>
  );
}
export function Art({
  o,
  hit,
  active = -1,
}: {
  o: Item;
  hit?: (e: PE, i: number) => void;
  active?: number;
}) {
  const { w, h, k, fill, stroke, border } = o,
    a = w / 2,
    b = h / 2;
  const style = { fill, stroke, strokeWidth: border };
  const text = {
    fontFamily: o.font,
    fontSize: o.size,
    fill: o.ink,
    fontWeight: o.bold ? 650 : 400,
  };
  if (tables.includes(k))
    return (
      <>
        {seats(o).map(
          (t) =>
            !t.hidden && (
              <g
                key={t.i}
                transform={`translate(${t.x.toFixed(6)} ${t.y.toFixed(6)}) rotate(${t.r.toFixed(6)}) scale(${(o.seatSize / 100).toFixed(6)})`}
                onPointerDown={(e) => hit?.(e, t.i)}
              >
                {active === t.i && (
                  <rect
                    x={-59}
                    y={-59}
                    width={118}
                    height={118}
                    fill="none"
                    stroke={purple}
                    strokeWidth={6}
                  />
                )}
                <Chair
                  k={t.k}
                  c={t.color}
                  s={o.seatStroke}
                  label={o.numbers ? t.label : ""}
                  labelAngle={t.labelAngle - o.r - t.r}
                  ink={o.ink}
                  font={o.font}
                  size={Math.min(44, (100 * o.size * 0.55) / o.seatSize)}
                />
              </g>
            ),
        )}
        {circ(k) ? (
          <ellipse rx={a} ry={b} {...style} />
        ) : (
          <rect x={-a} y={-b} width={w} height={h} rx={o.radius} {...style} />
        )}
        {o.show && (
          <text transform={`rotate(${(o.labelAngle ?? 0) - o.r})`} textAnchor="middle" dominantBaseline="central" {...text}>
            {o.label}
          </text>
        )}
      </>
    );
  if (chairs.includes(k))
    return (
      <g transform={`scale(${w / 100} ${h / 100})`}>
        <Chair
          k={k}
          s={stroke}
          c={fill}
          label={o.show ? o.label : ""}
          labelAngle={(o.labelAngle ?? 0) - o.r}
          font={o.font}
          ink={o.ink}
          bold={o.bold}
          size={(o.size * 100) / h}
        />
      </g>
    );
  if (k === "text")
    return (
      <text textAnchor="middle" dominantBaseline="central" {...text}>
        {o.label}
      </text>
    );
  if (k === "wall" || k === "line" || k === "arrow")
    return (
      <g
        stroke={fill}
        strokeWidth={h}
        fill="none"
        strokeLinecap={o.cap}
        strokeLinejoin="round"
      >
        <path d={`M${-a} 0 Q0 ${o.curve * 2} ${a} 0`} />
        {k === "arrow" && (
          <path
            d={`M${a - h * 3.6} ${-h * 3.4} L${a} 0 l${-h * 3.6} ${h * 3.4}`}
          />
        )}
      </g>
    );
  if (openings.includes(k))
    return (
      <g transform={`scale(${o.flip ? -1 : 1} ${o.side ? -1 : 1})`}>
        <rect x={-a} y={-b - 3} width={w} height={h + 6} fill="white" />
        {k === "window" ? (
          <g stroke={fill} strokeWidth={3}>
            <rect x={-a} y={-b} width={w} height={h} fill="#edf7ff" />
            <path d={`M${-a} 0 H${a} M0 ${-b} V${b}`} />
          </g>
        ) : (
          [1, ...(k === "double" ? [-1] : [])].map((i) => {
            const d = k === "double" ? a : w;
            return (
              <g
                key={i}
                transform={`scale(${i} 1) translate(${-a} 0)`}
                stroke={fill}
              >
                <path
                  d={`M0 0 V${-d} A${d} ${d} 0 0 1 ${d} 0 Z`}
                  fill="transparent"
                  strokeWidth={2}
                />
                <path d={`M0 0 V${-d}`} strokeWidth={h * 0.55} />
              </g>
            );
          })
        )}
      </g>
    );
  if (k === "plant")
    return (
      <g transform={`scale(${w / 140} ${h / 140})`}>
        <circle r={45} fill="#efe3d2" stroke="#c7b7a2" strokeWidth={3} />
        <circle r={36} fill="#897563" />
        {Array.from({ length: 13 }, (_, i) => (
          <g
            key={i}
            transform={`rotate(${i * 137}) scale(${i < 8 ? 1 - (i % 3) * 0.085 : 0.62})`}
          >
            <path
              d="M0 6 Q-31 -30 0 -71 Q30 -38 0 6"
              fill={i % 3 === 1 ? stroke : fill}
              stroke={stroke}
              strokeWidth={1.6}
            />
            <path d="M0 3 Q15 -32 0 -68" fill="white" opacity={0.23} />
            <path
              d="M0 3 V-55"
              stroke="white"
              strokeWidth={1.8}
              opacity={0.42}
            />
          </g>
        ))}
      </g>
    );
  if (k === "image")
    return (
      <image
        href={o.src}
        x={-a}
        y={-b}
        width={w}
        height={h}
        preserveAspectRatio="none"
      />
    );
  return k === "ellipse" ? (
    <ellipse rx={a} ry={b} {...style} />
  ) : (
    <rect x={-a} y={-b} width={w} height={h} rx={o.radius} {...style} />
  );
}
export function Thumb({ k }: { k: Kind }) {
  let o = make(k, 0, 0, "preview");
  o.show = false;
  if (k === "rect") {
    o.w = 194;
    o.h = 110;
    o.count = 4;
    o.layout = "long";
  }
  if (k === "oval") {
    o.fill = "#c7eddd";
    o.stroke = "#62ae94";
  }
  if (k === "square") {
    o.fill = "#cfe4ff";
    o.stroke = "#78a2d8";
  }
  if (tables.includes(k)) {
    o.seatColor = o.fill;
    o.seatStroke = o.stroke;
    o.border = 5;
  }
  if (chairs.includes(k)) {
    o.fill = "#e7e7ef";
    o.stroke = "#888b9c";
  }
  const d = tables.includes(k)
    ? o.h + 130
    : Math.max(o.h * 1.3, o.w * 0.68, openings.includes(k) ? o.w : 0);
  return (
    <svg
      viewBox={`${-d * 0.82} ${-d / 2 - (k === "door" ? o.w * 0.46 : k === "double" ? o.w * 0.22 : 0)} ${d * 1.64} ${d}`}
    >
      <Art o={o} />
    </svg>
  );
}
