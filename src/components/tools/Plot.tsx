"use client";

/** Minimal SVG plotting: axes with ticks, lines, bars, shaded areas, segments and points. */
export type Series = { points: [number, number][]; colour: string; dashed?: boolean; label?: string; width?: number };
export type Bars = { data: { x: number; y: number; highlight?: boolean }[]; colour: string; highlightColour?: string; width?: number };
export type Area = { points: [number, number][]; colour: string };
export type Segment = { x1: number; y1: number; x2: number; y2: number; colour: string };
export type Point = { x: number; y: number; colour: string; label?: string };

const W = 600, H = 380, PAD = { l: 48, r: 14, t: 14, b: 34 };

function ticks(min: number, max: number, count = 6): number[] {
  const span = max - min;
  if (!(span > 0)) return [min];
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0) ?? step0;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(Number(v.toFixed(10)));
  return out;
}
const label = (v: number) => (Math.abs(v) >= 1e4 || (Math.abs(v) < 1e-3 && v !== 0) ? v.toExponential(1) : String(Number(v.toFixed(4))));

export function Plot({
  x,
  y,
  lines = [],
  bars,
  areas = [],
  segments = [],
  points = [],
  xLabel,
  yLabel,
  ariaLabel,
}: {
  x: [number, number];
  y: [number, number];
  lines?: Series[];
  bars?: Bars;
  areas?: Area[];
  segments?: Segment[];
  points?: Point[];
  xLabel?: string;
  yLabel?: string;
  ariaLabel: string;
}) {
  // Coordinates are rounded so server and browser render identical markup.
  const r2 = (v: number) => Math.round(v * 100) / 100;
  const sx = (v: number) => r2(PAD.l + ((v - x[0]) / (x[1] - x[0])) * (W - PAD.l - PAD.r));
  const sy = (v: number) => r2(H - PAD.b - ((v - y[0]) / (y[1] - y[0])) * (H - PAD.t - PAD.b));
  const clipY = (v: number) => Math.max(y[0] - (y[1] - y[0]), Math.min(y[1] + (y[1] - y[0]), v));
  const path = (pts: [number, number][]) => {
    let d = "";
    let pen = false;
    for (const [px, py] of pts) {
      if (!Number.isFinite(py)) { pen = false; continue; }
      d += `${pen ? "L" : "M"}${sx(px).toFixed(1)},${sy(clipY(py)).toFixed(1)}`;
      pen = true;
    }
    return d;
  };
  const xt = ticks(x[0], x[1]);
  const yt = ticks(y[0], y[1]);
  const x0 = x[0] <= 0 && x[1] >= 0 ? sx(0) : null;
  const y0 = y[0] <= 0 && y[1] >= 0 ? sy(0) : null;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-xl bg-white text-zinc-400 dark:bg-zinc-950" role="img" aria-label={ariaLabel}>
      <defs>
        <clipPath id="plot-area"><rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b} /></clipPath>
      </defs>
      {xt.map((v) => <line key={`gx${v}`} x1={sx(v)} x2={sx(v)} y1={PAD.t} y2={H - PAD.b} stroke="currentColor" strokeOpacity={0.15} />)}
      {yt.map((v) => <line key={`gy${v}`} y1={sy(v)} y2={sy(v)} x1={PAD.l} x2={W - PAD.r} stroke="currentColor" strokeOpacity={0.15} />)}
      {x0 !== null && <line x1={x0} x2={x0} y1={PAD.t} y2={H - PAD.b} stroke="currentColor" strokeOpacity={0.6} />}
      {y0 !== null && <line y1={y0} y2={y0} x1={PAD.l} x2={W - PAD.r} stroke="currentColor" strokeOpacity={0.6} />}
      <g clipPath="url(#plot-area)">
        {areas.map((a, i) => (
          <path key={i} d={`${path(a.points)}L${sx(a.points.at(-1)![0])},${sy(Math.max(y[0], Math.min(y[1], 0)))}L${sx(a.points[0][0])},${sy(Math.max(y[0], Math.min(y[1], 0)))}Z`} fill={a.colour} fillOpacity={0.25} />
        ))}
        {bars?.data.map((b, i) => {
          const bw = (bars.width ?? 0.8) * ((W - PAD.l - PAD.r) / (x[1] - x[0]));
          return <rect key={i} x={r2(sx(b.x) - bw / 2)} y={sy(Math.max(0, b.y))} width={r2(bw)} height={r2(Math.abs(sy(0) - sy(b.y)))} fill={b.highlight ? bars.highlightColour ?? bars.colour : bars.colour} fillOpacity={b.highlight ? 0.95 : 0.55} />;
        })}
        {segments.map((s, i) => <line key={i} x1={sx(s.x1)} y1={sy(s.y1)} x2={sx(s.x2)} y2={sy(s.y2)} stroke={s.colour} strokeWidth={1.4} />)}
        {lines.map((l, i) => <path key={i} d={path(l.points)} fill="none" stroke={l.colour} strokeWidth={l.width ?? 2.2} strokeDasharray={l.dashed ? "6 5" : undefined} />)}
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={sx(p.x)} cy={sy(p.y)} r={5} fill={p.colour} />
            {p.label && <text x={sx(p.x) + 8} y={sy(p.y) - 8} fontSize={13} fill={p.colour}>{p.label}</text>}
          </g>
        ))}
      </g>
      {xt.map((v) => <text key={`lx${v}`} x={sx(v)} y={H - PAD.b + 16} fontSize={12} textAnchor="middle" fill="currentColor">{label(v)}</text>)}
      {yt.map((v) => <text key={`ly${v}`} x={PAD.l - 6} y={sy(v) + 4} fontSize={12} textAnchor="end" fill="currentColor">{label(v)}</text>)}
      {xLabel && <text x={W - PAD.r} y={H - 4} fontSize={12} textAnchor="end" fill="currentColor">{xLabel}</text>}
      {yLabel && <text x={4} y={PAD.t + 10} fontSize={12} fill="currentColor">{yLabel}</text>}
      {lines.some((l) => l.label) && (
        <g>
          {lines.filter((l) => l.label).map((l, i) => (
            <g key={i} transform={`translate(${PAD.l + 10},${PAD.t + 14 + i * 18})`}>
              <line x1={0} x2={18} y1={-4} y2={-4} stroke={l.colour} strokeWidth={3} strokeDasharray={l.dashed ? "4 3" : undefined} />
              <text x={24} y={0} fontSize={12} fill="currentColor">{l.label}</text>
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

export function Slider({ label, value, min, max, step, onChange, format }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; format?: (v: number) => string }) {
  return (
    <label className="block">
      <span className="flex justify-between text-xs text-zinc-500"><span>{label}</span><span className="font-mono tabular-nums">{format ? format(value) : value}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-indigo-600" aria-label={label} />
    </label>
  );
}

export function NumField({ label, value, onChange, step = "any", id }: { label: string; value: number | string; onChange: (v: string) => void; step?: string; id: string }) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <input id={id} className="input" type="number" inputMode="decimal" step={step} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
